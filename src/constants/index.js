const navLinks = [
    {
        id: 1,
        name: "Projects",
        type: "finder",
    },
    {
        id: 3,
        name: "Contact",
        type: "contact",
    },
    {
        id: 4,
        name: "Resume",
        type: "resume",
    },
];

const navIcons = [
    {
        id: 1,
        img: "/icons/wifi.svg",
    },
    {
        id: 2,
        img: "/icons/search.svg",
    },
    {
        id: 3,
        img: "/icons/user.svg",
    },
    {
        id: 4,
        img: "/icons/mode.svg",
    },
];

const dockApps = [
    {
        id: "finder",
        name: "Portfolio",
        icon: "finder.png",
        canOpen: true,
    },
    {
        id: "safari",
        name: "Articles",
        icon: "safari.png",
        canOpen: true,
    },
    {
        id: "photos",
        name: "Gallery",
        icon: "photos.png",
        canOpen: true,
    },
    {
        id: "contact",
        name: "Contact",
        icon: "contact.png",
        canOpen: true,
    },
    {
        id: "terminal",
        name: "Skills",
        icon: "terminal.png",
        canOpen: true,
    },
    {
        id: "resume",
        name: "Resume",
        icon: "pdf.png",
        canOpen: true,
    },
    {
        id: "trash",
        name: "Archive",
        icon: "trash.png",
        canOpen: true,
    },
];

const blogPosts = [
    {
        id: 1,
        date: "Nov 18, 2026",
        title:
            "Building Jikeleza with React Native: Real-Time Dispatch & Socket.io Sync",
        image: "/images/blog1.png",
        link: "https://github.com/Souravgne",
        summary: "How we engineered dual Rider & Driver ride-hailing apps with Zustand, Socket.io, Google Maps APIs, iKhokha payments, and Reanimated.",
    },
    {
        id: 2,
        date: "Oct 04, 2026",
        title: "Architecting Zilon-Wallet with React Native, Ethers.js & Viem",
        image: "/images/blog2.png",
        link: "https://github.com/Souravgne",
        summary: "Building cross-platform crypto transfers, token swaps, and strictly-typed financial workflows with TanStack Form and Zod.",
    },
    {
        id: 3,
        date: "Sep 15, 2026",
        title: "Scaling MyAstaLife for 2,700+ Users with React.js, Bun.js & Elysia.js",
        image: "/images/blog3.png",
        link: "https://myastalife.com/",
        summary: "Designing reliable direct-selling e-commerce payment, referral, and reward engines on Bun.js and Elysia.js.",
    },
];

const techStack = [
    {
        category: "Languages",
        items: ["JavaScript", "TypeScript", "C++", "Solidity", "SQL"],
    },
    {
        category: "Frontend & Mobile",
        items: ["React.js", "React Native", "Tailwind CSS", "Redux", "Zustand", "TanStack Query", "TanStack Form"],
    },
    {
        category: "Backend & Realtime",
        items: ["Bun.js", "Elysia.js", "Express.js", "REST APIs", "Socket.io", "Firebase"],
    },
    {
        category: "Databases",
        items: ["PostgreSQL", "MongoDB"],
    },
    {
        category: "Web3 & Maps",
        items: ["Ethers.js", "Viem", "Google Maps APIs"],
    },
    {
        category: "CS & DevOps",
        items: ["Data Structures", "Git/GitHub", "Linux", "Docker"],
    },
];

const socials = [
    {
        id: 1,
        text: "GitHub",
        icon: "/icons/github.svg",
        bg: "#24292f",
        link: "https://github.com/Souravgne",
    },
    {
        id: 2,
        text: "LinkedIn",
        icon: "/icons/linkedin.svg",
        bg: "#0a66c2",
        link: "https://www.linkedin.com/in/sourav-dubey00/",
    },
    {
        id: 3,
        text: "LeetCode",
        icon: "/icons/leetcode.svg",
        bg: "#f59e0b",
        link: "https://leetcode.com/u/Half-Engineer/",
    },
    {
        id: 4,
        text: "Code360",
        icon: "/icons/code360.svg",
        bg: "#f97316",
        link: "https://www.naukri.com/code360/profile/ea261369-a0e4-4cf0-b3b3-b774aff28e59",
    },
    {
        id: 5,
        text: "Portfolio",
        icon: "/icons/atom.svg",
        bg: "#34c759",
        link: "https://sourav.frpc.tech",
    },
];

const photosLinks = [
    {
        id: 1,
        icon: "/icons/gicon1.svg",
        title: "Library",
    },
    {
        id: 2,
        icon: "/icons/gicon2.svg",
        title: "Projects",
    },
    {
        id: 3,
        icon: "/icons/file.svg",
        title: "Mobile",
    },
    {
        id: 4,
        icon: "/icons/gicon5.svg",
        title: "Favorites",
    },
];

const gallery = [
    {
        id: 1,
        img: "/images/jikeleza%20cover%20.png",
        title: "Jikeleza Mobility Platform",
        category: "Mobile",
    },
    {
        id: 2,
        img: "/images/ek%20pehal%20cover.png",
        title: "Ek Pehal — Voice of Nation",
        category: "Projects",
    },
    {
        id: 3,
        img: "/images/faceonn%20cover.png.png",
        title: "Faceonn Video Conferencing",
        category: "Favorites",
    },
];

export {
    navLinks,
    navIcons,
    dockApps,
    blogPosts,
    techStack,
    socials,
    photosLinks,
    gallery,
};

const WORK_LOCATION = {
    id: 1,
    type: "work",
    name: "Projects",
    icon: "/icons/work.svg",
    kind: "folder",
    children: [
        // ▶ Project 1: Jikeleza
        {
            id: 5,
            name: "Jikeleza",
            icon: "/images/folder.png",
            kind: "folder",
            position: "top-10 left-5",
            windowPosition: "top-[5vh] left-5",
            techStack: ["React Native", "Expo", "TypeScript", "Node.js", "PostgreSQL"],
            summary: "Cross-platform mobile & web mobility platform with live route tracking and real-time booking.",
            children: [
                {
                    id: 1,
                    name: "Jikeleza Overview.txt",
                    icon: "/images/txt.png",
                    kind: "file",
                    fileType: "txt",
                    subtitle: "Jikeleza — React Native Mobility Platform",
                    position: "top-5 left-10",
                    description: [
                        "Jikeleza is a cross-platform mobility and commute app engineered with React Native, Expo, and TypeScript.",
                        "Designed for real-world reliability: live GPS route updates, offline-resilient booking queues, and sub-second screen transitions.",
                        "Powered by a Node.js + PostgreSQL backend with WebSocket trip updates and role-based driver/rider workflows.",
                        "Built end-to-end by Sourav Dubey — from mobile UI architecture to backend deployment.",
                    ],
                },
                {
                    id: 2,
                    name: "jikeleza.app",
                    icon: "/images/safari.png",
                    kind: "file",
                    fileType: "url",
                    internalUrl: "portfolio://projects/jikeleza",
                    href: "https://github.com/Souravgne",
                    position: "top-10 right-20",
                },
                {
                    id: 4,
                    name: "jikeleza-cover.png",
                    icon: "/images/image.png",
                    kind: "file",
                    fileType: "img",
                    position: "top-52 right-80",
                    imageUrl: "/images/jikeleza%20cover%20.png",
                },
            ],
        },

        // ▶ Project 2: Ek Pehal
        {
            id: 6,
            name: "Ek Pehal",
            icon: "/images/folder.png",
            kind: "folder",
            position: "top-52 right-80",
            windowPosition: "top-[20vh] left-7",
            techStack: ["React Native", "TypeScript", "Next.js", "Node.js", "PostgreSQL"],
            summary: "Civic social platform ('Voice of Nation') connecting citizens with community feeds, polls, and governance impact.",
            children: [
                {
                    id: 1,
                    name: "Ek Pehal Overview.txt",
                    icon: "/images/txt.png",
                    kind: "file",
                    fileType: "txt",
                    subtitle: "Ek Pehal — Civic Social & Impact Platform",
                    position: "top-5 right-10",
                    description: [
                        "Ek Pehal ('Voice of Nation') is a civic social platform built to connect citizens, community voices, and transparent public initiatives.",
                        "Features community feeds, trending topics, polls, verified editorial updates, notifications, and gamified civic impact profiles.",
                        "Built with React Native & TypeScript for mobile alongside a responsive web architecture and Node.js + PostgreSQL backend.",
                    ],
                },
                {
                    id: 2,
                    name: "ek-pehal.app",
                    icon: "/images/apps/swairaj/app-icon.png",
                    kind: "file",
                    fileType: "url",
                    internalUrl: "portfolio://projects/ek-pehal",
                    href: "https://apps.apple.com/in/app/ek-pehal/id6781161002",
                    position: "top-20 left-20",
                },
                {
                    id: 4,
                    name: "ek-pehal-cover.png",
                    icon: "/images/image.png",
                    kind: "file",
                    fileType: "img",
                    position: "top-52 left-80",
                    imageUrl: "/images/ek%20pehal%20cover.png",
                },
            ],
        },

        // ▶ Project 3: Faceonn
        {
            id: 8,
            name: "Faceonn",
            icon: "/images/folder.png",
            kind: "folder",
            position: "top-52 left-10",
            windowPosition: "top-[36vh] left-12",
            techStack: ["React", "TypeScript", "WebRTC", "Node.js", "PostgreSQL", "Docker"],
            summary: "HD video conferencing & virtual meeting platform at faceonn.com with scheduling, host controls, and live rooms.",
            children: [
                {
                    id: 1,
                    name: "Faceonn Overview.txt",
                    icon: "/images/txt.png",
                    kind: "file",
                    fileType: "txt",
                    subtitle: "Faceonn — HD Video Conferencing Platform (faceonn.com)",
                    position: "top-5 left-10",
                    description: [
                        "Faceonn (https://faceonn.com) is a full-stack video conferencing and virtual meeting platform built with React, TypeScript, WebRTC, and Node.js.",
                        "Includes instant & scheduled meetings, persistent room links, screen sharing, waiting rooms, passcodes, and an enterprise admin control center.",
                        "Demo Account Credentials (works live at https://faceonn.com):",
                        "Email: demo@gmail.com | Password: demo@123",
                    ],
                },
                {
                    id: 2,
                    name: "faceonn.com",
                    icon: "/images/apps/faceonn/app-icon.png",
                    kind: "file",
                    fileType: "url",
                    internalUrl: "https://faceonn.com",
                    href: "https://faceonn.com",
                    position: "top-10 right-20",
                },
                {
                    id: 4,
                    name: "faceonn-cover.png",
                    icon: "/images/image.png",
                    kind: "file",
                    fileType: "img",
                    position: "top-52 right-80",
                    imageUrl: "/images/faceonn%20cover.png.png",
                },
            ],
        },
    ],
};

const ABOUT_LOCATION = {
    id: 2,
    type: "about",
    name: "About Me",
    icon: "/icons/info.svg",
    kind: "folder",
    children: [
        {
            id: 1,
            name: "sourav-portrait.png",
            icon: "/images/image.png",
            kind: "file",
            fileType: "img",
            position: "top-10 left-5",
            imageUrl: "/images/profile.png",
        },
        {
            id: 2,
            name: "workspace.png",
            icon: "/images/image.png",
            kind: "file",
            fileType: "img",
            position: "top-28 right-72",
            imageUrl: "/images/adrian-2.jpg",
        },
        {
            id: 4,
            name: "about-sourav.txt",
            icon: "/images/txt.png",
            kind: "file",
            fileType: "txt",
            position: "top-60 left-5",
            subtitle: "Sourav Dubey — Software Engineer · Full Stack & Mobile",
            image: "/images/profile.png",
            description: [
                "Hey! I'm Sourav Dubey, a Software Engineer at Nature Forever Sciences Pvt. Ltd. (Mohali) based in Ludhiana, Punjab, India.",
                "I graduated with a B.Tech in Computer Science and Engineering (CGPA 8.07) from Guru Nanak Dev Engineering College, Ludhiana, and previously worked as a Web Developer at ToXsl Technologies.",
                "I specialize in React.js, React Native, TypeScript, Bun.js, Elysia.js, Zustand, TanStack Query, Socket.io, Ethers.js, and Viem—shipping production platforms like MyAstaLife (2,700+ users), Ek Pehal, Jikeleza, and Zilon-Wallet.",
                "Outside product engineering, I've solved 800+ LeetCode problems (Max rating 1657, Global Rank 805 / 29,608 in Bi-Weekly Contest 112) and earned Specialist at Code Studio.",
            ],
        },
    ],
};

const RESUME_LOCATION = {
    id: 3,
    type: "resume",
    name: "Resume",
    icon: "/icons/file.svg",
    kind: "folder",
    children: [
        {
            id: 1,
            name: "Sourav_Dubey_Resume.pdf",
            icon: "/images/pdf.png",
            kind: "file",
            fileType: "pdf",
            href: "/files/resume.pdf",
        },
    ],
};

const TRASH_LOCATION = {
    id: 4,
    type: "trash",
    name: "Archive",
    icon: "/icons/trash.svg",
    kind: "folder",
    children: [
        {
            id: 1,
            name: "early-prototype.png",
            icon: "/images/image.png",
            kind: "file",
            fileType: "img",
            position: "top-10 left-10",
            imageUrl: "/images/trash-1.png",
        },
        {
            id: 2,
            name: "legacy-layout.png",
            icon: "/images/image.png",
            kind: "file",
            fileType: "img",
            position: "top-40 left-80",
            imageUrl: "/images/trash-2.png",
        },
    ],
};

const LOCKED_LOCATION = {
    id: 5,
    type: "locked",
    name: "Locked Folder",
    icon: "/images/folder.png",
    kind: "folder",
    isLocked: true,
    children: [
        {
            id: 1,
            name: "documents.pdf",
            icon: "/images/pdf.png",
            kind: "file",
            fileType: "pdf",
            subtitle: "Protected Document",
            href: "/files/documents.pdf",
        },
    ],
};

export const locations = {
    work: WORK_LOCATION,
    about: ABOUT_LOCATION,
    resume: RESUME_LOCATION,
    trash: TRASH_LOCATION,
    locked: LOCKED_LOCATION,
};

const INITIAL_Z_INDEX = 1000;

const WINDOW_CONFIG = {
    finder: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    contact: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    resume: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    safari: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    photos: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    terminal: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    calendar: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    weather: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    music: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    txtfile: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    imgfile: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    pdffile: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    aboutThisMac: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    systemSettings: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    appStore: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    portfolioHelp: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    jikeleza: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    swairaj: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
};

export { INITIAL_Z_INDEX, WINDOW_CONFIG };
