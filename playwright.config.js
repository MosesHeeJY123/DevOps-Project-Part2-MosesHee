const { defineConfig, devices } = require("@playwright/test");
const path = require("path");

// Use a separate JSON file for frontend testing
const testPostsFile = path.join(
    __dirname,
    "e2e",
    ".test-data",
    "posts.json"
);

module.exports = defineConfig({

    testDir: "./e2e",

    // Run tests sequentially because they share the same test data
    fullyParallel: false,
    workers: 1,

    // Do not automatically retry failed tests
    retries: 0,

    // Display terminal results and generate an HTML report
    reporter: [
        ["list"],
        ["html", { open: "never" }]
    ],

    use: {
        baseURL: "http://localhost:5050",
        headless: true,

        // Capture a screenshot when a test fails
        screenshot: "only-on-failure",

        // Keep the video recording if a test fails
        video: "retain-on-failure",

        // Keep the trace to help investigate failed tests
        trace: "retain-on-failure"
    },

    // Test CampusBlog across different browsers
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"] }
        },
        {
            name: "firefox",
            use: { ...devices["Desktop Firefox"] }
        },
        {
            name: "webkit",
            use: { ...devices["Desktop Safari"] }
        }
    ],

    // Automatically start CampusBlog before running frontend tests
    webServer: {
        command: "node index.js",
        url: "http://localhost:5050",
        reuseExistingServer: false,
        timeout: 30000,

        // Pass the test storage location to the backend
        env: {
            CAMPUSBLOG_POSTS_FILE: testPostsFile
        }
    }
});