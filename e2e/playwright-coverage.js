const fs = require("fs");
const path = require("path");

// Location for temporary browser coverage data
const coverageDir = path.join(
    process.cwd(), "coverage", "temp"
);

// Start collecting JavaScript coverage before loading the page
async function startCoverage(page, browserName) {

    // Playwright JavaScript coverage is supported by Chromium
    if (browserName !== "chromium") return;

    await page.coverage.startJSCoverage({
        resetOnNavigation: false
    });
}

// Save coverage collected during the test
async function stopCoverage(page, browserName, testInfo) {

    if (browserName !== "chromium") return;

    const coverage = await page.coverage.stopJSCoverage();

    // Only collect my Create Blog Post frontend source file
    const featureCoverage = coverage.filter(entry => {
        return entry.url.endsWith("/js/MosesHee.js");
    });

    fs.mkdirSync(coverageDir, {
        recursive: true
    });

    // Save each test's coverage separately
    const fileName = `${testInfo.testId}.json`;

    fs.writeFileSync(
        path.join(coverageDir, fileName),
        JSON.stringify(featureCoverage),
        "utf8"
    );
}

module.exports = {
    startCoverage,
    stopCoverage
};