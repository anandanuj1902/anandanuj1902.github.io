/**
 * Anuj Anand — Portfolio Configuration (Edit This File!)
 * ============================================================
 * This file holds everything you can customize by hand:
 *   - Bio, headline, education, and social links
 *   - Projects, work experience, and extra skills
 *
 * Your Codeforces & LeetCode stats live separately in `data/stats.js`
 * so running `scripts/sync-stats.ps1` refreshes live coding metrics
 * without overwriting your personal edits here.
 */
window.PORTFOLIO_CONFIG = {
  meta: {
    siteTitle: "Anuj Anand — Competitive Programmer & Software Developer",
    description:
      "Portfolio of Anuj Anand (NIT Jamshedpur) — LeetCode Guardian (Top 0.1%, Peak 2754) & Codeforces Candidate Master (Peak 1917), with 2,945+ algorithmic problems solved.",
  },

  profile: {
    name: "Anuj Anand",
    initials: "AA",
    role: "Competitive Programmer & Algorithmic Problem Solver",
    availability: "NIT Jamshedpur · Open to Opportunities",
    headline:
      "Algorithmic problem solver turning complex data structures into fast, clean code.",
    bio: "I'm a computer science enthusiast from NIT Jamshedpur with a deep focus on competitive programming, algorithms, and data structures. Across nearly 3,000 solved problems and 190+ rated contests on Codeforces and LeetCode, I enjoy dissecting hard dynamic programming, graph theory, and range-query challenges — and building interactive visualizers to make them intuitive.",
    institution: "NIT Jamshedpur",
    location: "Jamshedpur / Patna, India",
    primaryLanguage: "C++",

    // Fill in any empty string below to automatically display that link on the site.
    links: {
      codeforces: "https://codeforces.com/profile/__anuj",
      leetcode: "https://leetcode.com/u/coleworld223/",
      github: "https://github.com/anandanuj1902",
      linkedin: "", // e.g. "https://linkedin.com/in/your-handle"
      email: "",    // e.g. "you@example.com"
      resume: "",   // e.g. "./assets/Anuj_Anand_Resume.pdf" or Google Drive link
    },

    handles: {
      codeforces: "__anuj",
      leetcode: "coleworld223",
      github: "anandanuj1902",
    },
  },

  // Add new projects by appending another object to this array!
  projects: [
    {
      title: "Data Structure Simulators",
      status: "Live",
      year: "2026",
      tagline:
        "Interactive, renderable SVG visualizers for competitive programming data structures.",
      description:
        "Browser-based step-by-step visualization engine featuring Segment Tree (with lazy propagation) and Disjoint Set Union (Union-Find). Built to make range queries, lazy updates, path compression, and tree state transitions visually clear.",
      highlights: [
        "Interactive Segment Tree with range updates & lazy propagation",
        "Disjoint Set Union (Union-Find) visualizer with live tree merging",
        "Custom SVG canvas rendering architecture in modular vanilla JavaScript",
      ],
      tech: [
        "JavaScript",
        "SVG Canvas",
        "Segment Tree",
        "Lazy Propagation",
        "Union-Find (DSU)",
      ],
      liveUrl: "https://anandanuj1902.github.io/data-structure-simulators/",
      repoUrl: "https://github.com/anandanuj1902/data-structure-simulators",
      previewType: "segtree", // Visual diagram accent for the project card
      featured: true,
    },
  ],

  // Add internships, work experience, or leadership roles here.
  // The Experience section automatically appears as soon as you add 1+ entries!
  experience: [
    // Example:
    // {
    //   role: "Software Engineering Intern",
    //   organization: "Company Name",
    //   period: "May 2026 – Jul 2026",
    //   location: "Bengaluru, India",
    //   highlights: [
    //     "Designed and shipped ...",
    //     "Reduced latency by ...",
    //   ],
    // },
  ],

  education: [
    {
      institution: "National Institute of Technology, Jamshedpur",
      shortName: "NIT Jamshedpur",
      location: "Jamshedpur, Jharkhand, India",
      focus: "Algorithms, Data Structures & Software Engineering",
      highlights: [
        "Codeforces Candidate Master (Max 1917) — 1,941+ unique problems solved across 133 rated contests",
        "LeetCode Guardian (Top 0.1% globally, Peak 2754) — 1,004+ problems solved including 284 Hards",
        "Solved Codeforces problems up to 2800 rating across Trees, DP, Graphs, and Data Structures",
      ],
    },
  ],

  // Add extra frameworks, databases, or tools here anytime!
  additionalSkills: [
    { group: "Languages", items: ["C++ (17/20/23)", "Python 3", "JavaScript"] },
    {
      group: "Core CS & Algorithms",
      items: [
        "Dynamic Programming",
        "Graph Theory & Trees",
        "Segment Trees & BIT",
        "Disjoint Set Union",
        "Binary Search & Greedy",
        "Bitmasking & Number Theory",
      ],
    },
    {
      group: "Engineering & Tools",
      items: ["STL & Templates", "SVG Visualization", "Git & GitHub", "HTML5 & CSS3"],
    },
  ],
};
