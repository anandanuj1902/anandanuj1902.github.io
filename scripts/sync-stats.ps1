<#
.SYNOPSIS
    Syncs live Codeforces (__anuj) and LeetCode (coleworld223) statistics into data/stats.js.
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\scripts\sync-stats.ps1
#>
param(
    [string]$CodeforcesHandle = "__anuj",
    [string]$LeetCodeUsername = "coleworld223"
)

$ErrorActionPreference = 'Stop'

function Format-UnixMonth($ts) {
    return [DateTimeOffset]::FromUnixTimeSeconds([long]$ts).ToString("MMM yyyy")
}

function Format-UnixDate($ts) {
    return [DateTimeOffset]::FromUnixTimeSeconds([long]$ts).ToString("yyyy-MM-dd")
}

Write-Host "Fetching Codeforces data for '$CodeforcesHandle'..." -ForegroundColor Cyan
$cfInfo = (Invoke-RestMethod -Uri "https://codeforces.com/api/user.info?handles=$CodeforcesHandle" -TimeoutSec 20).result[0]
$cfRating = (Invoke-RestMethod -Uri "https://codeforces.com/api/user.rating?handle=$CodeforcesHandle" -TimeoutSec 20).result
$cfStatus = (Invoke-RestMethod -Uri "https://codeforces.com/api/user.status?handle=$CodeforcesHandle" -TimeoutSec 35).result

$solved = @{}
$tagCounts = @{}
$ratingBuckets = @{}
$acCount = 0

foreach ($sub in $cfStatus) {
    if ($sub.verdict -eq "OK") {
        $acCount++
        $p = $sub.problem
        $key = "$($p.contestId)-$($p.index)-$($p.name)"
        if (-not $solved.ContainsKey($key)) {
            $rVal = if ($p.rating) { [int]$p.rating } else { 0 }
            $solved[$key] = [PSCustomObject]@{
                contestId = $p.contestId
                index     = $p.index
                name      = $p.name
                rating    = $rVal
                tags      = @($p.tags)
            }
            if ($rVal -gt 0) {
                $rKey = "$rVal"
                if (-not $ratingBuckets.ContainsKey($rKey)) { $ratingBuckets[$rKey] = 0 }
                $ratingBuckets[$rKey]++
            }
            foreach ($t in $p.tags) {
                if (-not $tagCounts.ContainsKey($t)) { $tagCounts[$t] = 0 }
                $tagCounts[$t]++
            }
        }
    }
}

$ratedSolved = @($solved.Values | Where-Object { $_.rating -gt 0 })
$maxProblemRating = ($ratedSolved | Measure-Object -Property rating -Maximum).Maximum
$hardestProblems = @($ratedSolved | Sort-Object @{Expression="rating";Descending=$true}, @{Expression="contestId";Descending=$true} | Select-Object -First 8)
$peakCfContest = $cfRating | Sort-Object newRating -Descending | Select-Object -First 1
$topCfContests = @($cfRating | Sort-Object rank | Select-Object -First 6)

$cfBucketsOrdered = @()
foreach ($k in ($ratingBuckets.Keys | Sort-Object { [int]$_ })) {
    $cfBucketsOrdered += [ordered]@{ rating = [int]$k; count = [int]$ratingBuckets[$k] }
}

$cfSolvedByBand = [ordered]@{
    "800-1100"  = @($ratedSolved | Where-Object { $_.rating -ge 800  -and $_.rating -le 1100 }).Count
    "1200-1400" = @($ratedSolved | Where-Object { $_.rating -ge 1200 -and $_.rating -le 1400 }).Count
    "1500-1700" = @($ratedSolved | Where-Object { $_.rating -ge 1500 -and $_.rating -le 1700 }).Count
    "1800-2000" = @($ratedSolved | Where-Object { $_.rating -ge 1800 -and $_.rating -le 2000 }).Count
    "2100-2300" = @($ratedSolved | Where-Object { $_.rating -ge 2100 -and $_.rating -le 2300 }).Count
    "2400+"     = @($ratedSolved | Where-Object { $_.rating -ge 2400 }).Count
}

Write-Host "Fetching LeetCode data for '$LeetCodeUsername'..." -ForegroundColor Cyan
$lcQuery = @'
query getFullProfile($username: String!) {
  allQuestionsCount { difficulty count }
  matchedUser(username: $username) {
    username
    profile { realName userAvatar location school ranking }
    languageProblemCount { languageName problemsSolved }
    tagProblemCounts {
      advanced { tagName problemsSolved }
      intermediate { tagName problemsSolved }
      fundamental { tagName problemsSolved }
    }
    submitStatsGlobal { acSubmissionNum { difficulty count submissions } }
    badges { displayName icon creationDate }
  }
  userContestRanking(username: $username) {
    attendedContestsCount
    rating
    globalRanking
    totalParticipants
    topPercentage
    badge { name }
  }
  userContestRankingHistory(username: $username) {
    attended
    rating
    ranking
    problemsSolved
    totalProblems
    contest { title startTime }
  }
  recentAcSubmissionList(username: $username, limit: 8) {
    title titleSlug timestamp lang
  }
}
'@
$lcBody = @{ query = $lcQuery; variables = @{ username = $LeetCodeUsername } } | ConvertTo-Json -Depth 5
$lcData = (Invoke-RestMethod -Uri "https://leetcode.com/graphql" -Method Post -ContentType "application/json" -Body $lcBody -Headers @{ "User-Agent" = "Mozilla/5.0"; "Referer" = "https://leetcode.com/u/$LeetCodeUsername/" } -TimeoutSec 25).data

$mu = $lcData.matchedUser
$lcRanking = $lcData.userContestRanking
$lcRatedHistory = @($lcData.userContestRankingHistory | Where-Object { $_.attended -eq $true -and $_.ranking -gt 0 })
$lcPeakContest = $lcRatedHistory | Sort-Object rating -Descending | Select-Object -First 1
$lcBestContests = @($lcRatedHistory | Sort-Object ranking | Select-Object -First 6)

$lcDiff = @{}
foreach ($item in $mu.submitStatsGlobal.acSubmissionNum) { $lcDiff[$item.difficulty] = [int]$item.count }
$lcTotals = @{}
foreach ($item in $lcData.allQuestionsCount) { $lcTotals[$item.difficulty] = [int]$item.count }

$lcBadges = @()
foreach ($b in $mu.badges) {
    $iconUrl = $b.icon
    if ($iconUrl -and $iconUrl.StartsWith("/")) { $iconUrl = "https://leetcode.com$iconUrl" }
    $lcBadges += [ordered]@{ name = $b.displayName; icon = $iconUrl; date = $b.creationDate }
}

$highlights = @()
foreach ($c in $topCfContests) {
    $delta = [int]$c.newRating - [int]$c.oldRating
    $highlights += [ordered]@{
        platform    = "Codeforces"
        contest     = $c.contestName
        rank        = [int]$c.rank
        ratingAfter = [int]$c.newRating
        delta       = $delta
        date        = Format-UnixMonth $c.ratingUpdateTimeSeconds
        url         = "https://codeforces.com/contest/$($c.contestId)"
        note        = if ($c.newRating -ge 1900) { "Candidate Master" } elseif ($c.rank -le 20) { "Top 15 Global" } elseif ($c.rank -le 100) { "Top 100 Global" } else { "Top 250 Div. 2" }
    }
}
foreach ($c in $lcBestContests) {
    $slug = ($c.contest.title.ToLower() -replace '[^a-z0-9]+', '-').Trim('-')
    $highlights += [ordered]@{
        platform    = "LeetCode"
        contest     = $c.contest.title
        rank        = [int]$c.ranking
        ratingAfter = [math]::Round([double]$c.rating)
        delta       = $null
        date        = Format-UnixMonth $c.contest.startTime
        url         = "https://leetcode.com/contest/$slug/"
        note        = "$($c.problemsSolved)/$($c.totalProblems) Solved"
    }
}
$highlights = @($highlights | Sort-Object rank)

$stats = [ordered]@{
    syncedAt = (Get-Date).ToString("yyyy-MM-dd")
    avatars  = [ordered]@{
        codeforces = $cfInfo.titlePhoto
        leetcode   = $mu.profile.userAvatar
    }
    summary  = [ordered]@{
        totalProblemsSolved     = [int]$solved.Count + [int]$lcDiff["All"]
        totalContests           = [int]$cfRating.Count + [int]$lcRanking.attendedContestsCount
        cfPeakRating            = [int]$cfInfo.maxRating
        lcPeakRating            = [math]::Round([double]$lcPeakContest.rating)
        lcTopPercentage         = [double]$lcRanking.topPercentage
        maxProblemRating        = [int]$maxProblemRating
        highRatedSolved2100Plus = [int]$cfSolvedByBand["2100-2300"] + [int]$cfSolvedByBand["2400+"]
    }
    codeforces = [ordered]@{
        handle              = $cfInfo.handle
        profileUrl          = "https://codeforces.com/profile/$($cfInfo.handle)"
        rating              = [int]$cfInfo.rating
        rank                = $cfInfo.rank
        maxRating           = [int]$cfInfo.maxRating
        maxRank             = $cfInfo.maxRank
        contests            = [int]$cfRating.Count
        uniqueSolved        = [int]$solved.Count
        totalSubmissions    = [int]$cfStatus.Count
        acceptedSubmissions = [int]$acCount
        friends             = [int]$cfInfo.friendOfCount
        memberSince         = Format-UnixMonth $cfInfo.registrationTimeSeconds
        peakContest         = [ordered]@{
            name   = $peakCfContest.contestName
            rating = [int]$peakCfContest.newRating
            rank   = [int]$peakCfContest.rank
            date   = Format-UnixMonth $peakCfContest.ratingUpdateTimeSeconds
            url    = "https://codeforces.com/contest/$($peakCfContest.contestId)"
        }
        solvedByBand    = $cfSolvedByBand
        ratingBuckets   = $cfBucketsOrdered
        topTags         = @($tagCounts.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 12 | ForEach-Object { [ordered]@{ name = $_.Key; count = [int]$_.Value } })
        hardestProblems = @($hardestProblems | ForEach-Object {
            [ordered]@{
                id     = "$($_.contestId)$($_.index)"
                name   = $_.name
                rating = [int]$_.rating
                tags   = @($_.tags | Select-Object -First 4)
                url    = "https://codeforces.com/problemset/problem/$($_.contestId)/$($_.index)"
            }
        })
        ratingHistory = @($cfRating | ForEach-Object {
            [ordered]@{
                c  = $_.contestName
                r  = [int]$_.newRating
                d  = [int]$_.newRating - [int]$_.oldRating
                rk = [int]$_.rank
                t  = [long]$_.ratingUpdateTimeSeconds
                dt = Format-UnixDate $_.ratingUpdateTimeSeconds
            }
        })
    }
    leetcode = [ordered]@{
        username          = $mu.username
        profileUrl        = "https://leetcode.com/u/$($mu.username)/"
        rating            = [math]::Round([double]$lcRanking.rating)
        peakRating        = [math]::Round([double]$lcPeakContest.rating)
        badge             = $lcRanking.badge.name
        globalRanking     = [int]$lcRanking.globalRanking
        totalParticipants = [int]$lcRanking.totalParticipants
        topPercentage     = [double]$lcRanking.topPercentage
        contests          = [int]$lcRanking.attendedContestsCount
        profileRanking    = [int]$mu.profile.ranking
        solved            = [ordered]@{
            all         = $lcDiff["All"]
            easy        = $lcDiff["Easy"]
            medium      = $lcDiff["Medium"]
            hard        = $lcDiff["Hard"]
            totalAll    = $lcTotals["All"]
            totalEasy   = $lcTotals["Easy"]
            totalMedium = $lcTotals["Medium"]
            totalHard   = $lcTotals["Hard"]
        }
        languages = @($mu.languageProblemCount | Sort-Object problemsSolved -Descending | ForEach-Object {
            [ordered]@{ name = $_.languageName; count = [int]$_.problemsSolved }
        })
        badges = $lcBadges
        tags   = [ordered]@{
            advanced     = @($mu.tagProblemCounts.advanced     | Sort-Object problemsSolved -Descending | Select-Object -First 10 | ForEach-Object { [ordered]@{ name = $_.tagName; count = [int]$_.problemsSolved } })
            intermediate = @($mu.tagProblemCounts.intermediate | Sort-Object problemsSolved -Descending | Select-Object -First 10 | ForEach-Object { [ordered]@{ name = $_.tagName; count = [int]$_.problemsSolved } })
            fundamental  = @($mu.tagProblemCounts.fundamental  | Sort-Object problemsSolved -Descending | Select-Object -First 8  | ForEach-Object { [ordered]@{ name = $_.tagName; count = [int]$_.problemsSolved } })
        }
        recentSubmissions = @($lcData.recentAcSubmissionList | ForEach-Object {
            [ordered]@{
                title = $_.title
                slug  = $_.titleSlug
                lang  = $_.lang
                date  = Format-UnixDate $_.timestamp
                url   = "https://leetcode.com/problems/$($_.titleSlug)/"
            }
        })
        ratingHistory = @($lcRatedHistory | ForEach-Object {
            [ordered]@{
                c  = $_.contest.title
                r  = [math]::Round([double]$_.rating)
                rk = [int]$_.ranking
                s  = "$($_.problemsSolved)/$($_.totalProblems)"
                t  = [long]$_.contest.startTime
                dt = Format-UnixDate $_.contest.startTime
            }
        })
    }
    contestHighlights = $highlights
}

$repoRoot = Split-Path -Parent $PSScriptRoot
$outPath = Join-Path $repoRoot "data\stats.js"
$compactJson = $stats | ConvertTo-Json -Depth 10 -Compress
$content = "// Auto-generated by scripts/sync-stats.ps1 on $($stats.syncedAt). Do not edit manually.`nwindow.PORTFOLIO_STATS = $compactJson;`n"

$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText($outPath, $content, $utf8NoBom)
Write-Host "Updated $outPath ($($content.Length) bytes)" -ForegroundColor Green
Write-Host "Totals: $($stats.summary.totalProblemsSolved) solved | $($stats.summary.totalContests) contests | CF $($stats.codeforces.rating) (max $($stats.codeforces.maxRating)) | LC $($stats.leetcode.rating) (peak $($stats.leetcode.peakRating))" -ForegroundColor Green
