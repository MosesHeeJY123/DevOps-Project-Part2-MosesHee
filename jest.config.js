module.exports = {

    testEnvironment: "node",

    // Only run backend and API tests
    testMatch: ["<rootDir>/tests/**/*.test.js"],

    // Measure coverage for the Create Blog Post backend files
    collectCoverageFrom: [
        "models/Post.js",
        "utils/MosesHeeUtil.js"
    ],

    coverageDirectory: "coverage/backend-api",

    coverageReporters: [
        "text",
        "html"
    ],

    // Require a minimum of 90% for each coverage metric
    coverageThreshold: {
        global: {
            statements: 90,
            branches: 90,
            functions: 90,
            lines: 90
        }
    }
};