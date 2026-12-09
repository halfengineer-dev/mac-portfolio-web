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
            "Building Jikeleza with React Native: 60 FPS Mobility & Offline-First Sync",
        image: "/images/blog1.png",
        link: "https://github.com/souravdubey",
        summary: "How we engineered smooth map gestures, background location tracking, and resilient offline queues in React Native & Expo.",
    },
    {
        id: 2,
        date: "Oct 04, 2026",
        title: "Smart Contract Security Patterns for Full-Stack Web3 Engineers",
        image: "/images/blog2.png",
        link: "https://github.com/souravdubey",
        summary: "Practical Solidity guards, gas-efficient storage layouts, and seamless wagmi + TypeScript frontend integration.",
    },
    {
        id: 3,
        date: "Sep 15, 2026",
        title: "GSAP Timelines & Native-Feeling Web Interfaces in React 19",
        image: "/images/blog3.png",
        link: "https://github.com/souravdubey",
        summary: "Designing desktop-class spring curves, context-scoped cleanup, and reduced-motion accessibility with GSAP.",
    },
];

const techStack = [
    {
        category: "Frontend",
        items: ["React.js", "Next.js", "TypeScript", "GSAP"],
    },
    {
        category: "Mobile",
        items: ["React Native", "Expo", "iOS & Android"],
    },
    {
        category: "Blockchain",
        items: ["Solidity", "ethers.js", "Web3.js", "Smart Contracts"],
    },
    {
        category: "Styling",
        items: ["Tailwind CSS", "Sass", "CSS3"],
    },
    {
        category: "Backend",
        items: ["Node.js", "Express", "NestJS", "Hono"],
    },
    {
        category: "Database",
        items: ["PostgreSQL", "MongoDB", "Redis"],
    },
    {
        category: "Dev Tools",
        items: ["Git", "GitHub", "Docker", "Vite"],
    },
];

const socials = [
    {
        id: 1,
        text: "GitHub",
        icon: "/icons/github.svg",
        bg: "#24292f",
        link: "https://github.com/souravdubey",
    },
    {
        id: 2,
        text: "Portfolio",
        icon: "/icons/atom.svg",
        bg: "#34c759",
        link: "https://souravdubey.dev",
    },
    {
        id: 3,
        text: "Twitter/X",
        icon: "/icons/twitter.svg",
        bg: "#1da1f2",
        link: "https://x.com/souravdubey",
    },
    {
        id: 4,
        text: "LinkedIn",
        icon: "/icons/linkedin.svg",
        bg: "#0a66c2",
        link: "https://www.linkedin.com/in/souravdubey",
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
        icon: "/icons/gicon4.svg",
        title: "Blockchain",
    },
    {
        id: 5,
        icon: "/icons/gicon5.svg",
        title: "Favorites",
    },
];

const gallery = [
    {
        id: 1,
        img: "/images/gal1.png",
        title: "Jikeleza Mobile App UI",
        category: "Mobile",
    },
    {
        id: 2,
        img: "/images/gal2.png",
        title: "ChainVault dApp Dashboard",
        category: "Blockchain",
    },
    {
        id: 3,
        img: "/images/gal3.png",
        title: "AI Resume Analyzer",
        category: "Projects",
    },
    {
        id: 4,
        img: "/images/gal4.png",
        title: "Full-Stack Design System",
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
                    href: "https://github.com/souravdubey",
                    position: "top-10 right-20",
                },
                {
                    id: 4,
                    name: "jikeleza-preview.png",
                    icon: "/images/image.png",
                    kind: "file",
                    fileType: "img",
                    position: "top-52 right-80",
                    imageUrl: "/images/project-3.png",
                },
            ],
        },

        // ▶ Project 2: ChainVault Web3
        {
            id: 6,
            name: "ChainVault DeFi",
            icon: "/images/folder.png",
            kind: "folder",
            position: "top-52 right-80",
            windowPosition: "top-[20vh] left-7",
            techStack: ["Solidity", "Next.js", "TypeScript", "ethers.js", "Tailwind CSS"],
            summary: "Decentralized multi-sig vault & token analytics dApp with EVM smart contracts.",
            children: [
                {
                    id: 1,
                    name: "ChainVault Architecture.txt",
                    icon: "/images/txt.png",
                    kind: "file",
                    fileType: "txt",
                    subtitle: "ChainVault — Blockchain & Smart Contract Platform",
                    position: "top-5 right-10",
                    description: [
                        "ChainVault is a non-custodial treasury & smart contract interaction interface built on EVM-compatible networks.",
                        "Features Solidity multi-signature approval workflows, gas estimation previews, and real-time on-chain event indexing.",
                        "Frontend crafted in Next.js, TypeScript, and ethers.js for crisp wallet connectivity and transaction clarity.",
                    ],
                },
                {
                    id: 2,
                    name: "chainvault.eth",
                    icon: "/images/safari.png",
                    kind: "file",
                    fileType: "url",
                    internalUrl: "portfolio://projects/chainvault",
                    href: "https://github.com/souravdubey",
                    position: "top-20 left-20",
                },
                {
                    id: 4,
                    name: "chainvault.png",
                    icon: "/images/image.png",
                    kind: "file",
                    fileType: "img",
                    position: "top-52 left-80",
                    imageUrl: "/images/project-2.png",
                },
            ],
        },

        // ▶ Project 3: Nike / AI Resume Analyzer / Full-Stack Storefront
        {
            id: 7,
            name: "AI Resume Analyzer",
            icon: "/images/folder.png",
            kind: "folder",
            position: "top-10 left-80",
            windowPosition: "top-[33vh] left-7",
            techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Node.js"],
            summary: "AI-powered ATS keyword analysis and resume impact scorer built with Next.js.",
            children: [
                {
                    id: 1,
                    name: "AI Resume Analyzer.txt",
                    icon: "/images/txt.png",
                    kind: "file",
                    fileType: "txt",
                    subtitle: "AI Resume Analyzer — Full Stack Web App",
                    position: "top-5 left-10",
                    description: [
                        "AI Resume Analyzer helps developers optimize resumes with instant structured feedback on ATS keywords and readability.",
                        "Built with Next.js, TypeScript, and Tailwind CSS for fast server-side rendering and clean diagnostic reporting.",
                    ],
                },
                {
                    id: 2,
                    name: "resume-analyzer.dev",
                    icon: "/images/safari.png",
                    kind: "file",
                    fileType: "url",
                    internalUrl: "portfolio://projects/ai-resume-analyzer",
                    href: "https://github.com/souravdubey",
                    position: "top-10 right-20",
                },
                {
                    id: 4,
                    name: "preview.png",
                    icon: "/images/image.png",
                    kind: "file",
                    fileType: "img",
                    position: "top-52 right-80",
                    imageUrl: "/images/project-1.png",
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
            imageUrl: "/images/adrian.jpg",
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
            subtitle: "Sourav Dubey — Full Stack, App & Blockchain Developer",
            image: "/images/adrian.jpg",
            description: [
                "Hey! I'm Sourav Dubey, a Full Stack Developer, App Developer, and Blockchain Enthusiast based in Ludhiana, India.",
                "I specialize in React, Next.js, TypeScript, React Native (Expo), Node.js, and EVM smart contracts—building products that feel fast, cohesive, and deeply intentional.",
                "From mobile apps like Jikeleza to Web3 decentralized interfaces and GSAP-driven desktop experiences, I care equally about clean architecture and tactile UX.",
                "When I'm not shipping code, I'm exploring decentralized protocols, refining micro-interactions, and building developer tools.",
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

export const locations = {
    work: WORK_LOCATION,
    about: ABOUT_LOCATION,
    resume: RESUME_LOCATION,
    trash: TRASH_LOCATION,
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
    aboutThisMac: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    systemSettings: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    appStore: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    portfolioHelp: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    jikeleza: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
    swairaj: { isOpen: false, isMinimized: false, isMaximized: false, zIndex: INITIAL_Z_INDEX, data: null },
};

export { INITIAL_Z_INDEX, WINDOW_CONFIG };
