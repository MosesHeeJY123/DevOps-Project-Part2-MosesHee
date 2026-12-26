const fs = require("fs").promises;
const path = require("path");
const v8toIstanbul = require("v8-to-istanbul");
const reports = require("istanbul-reports");
const { createContext } = require("istanbul-lib-report");
const { createCoverageMap } = require("istanbul-lib-coverage");

// Locations of the collected coverage data and final report
const coverageDir = path.join(process.cwd(), "coverage", "temp");
const istanbulCoverageDir = path.join(
    process.cwd(), "coverage", "frontend"
);

// Source file for the Create Blog Post feature
const targetFile = path.join(
    process.cwd(), "public", "js", "MosesHee.js"
);

async function convertCoverage() {

    // Check that coverage data exists
    try {
        await fs.access(coverageDir);
    } catch {
        console.log("No coverage data found.");
        process.exitCode = 1;
        return;
    }

    const coverageMap = createCoverageMap();
    const files = await fs.readdir(coverageDir);

    // Read coverage data collected from each frontend test
    for (const file of files) {

        if (!file.endsWith(".json")) continue;

        const v8Coverage = JSON.parse(
            await fs.readFile(
                path.join(coverageDir, file),
                "utf8"
            )
        );

        for (const entry of v8Coverage) {

            if (!entry.url || !entry.source) continue;

            // Only measure coverage for my Create Blog Post feature
            const pathname = new URL(entry.url).pathname;

            if (pathname !== "/js/MosesHee.js") continue;

            try {

                // Convert browser coverage into Istanbul format
                const converter = v8toIstanbul(
                    targetFile,
                    0,
                    { source: entry.source }
                );

                await converter.load();
                converter.applyCoverage(entry.functions);

                // Combine coverage from different test cases
                coverageMap.merge(converter.toIstanbul());

            } catch (error) {

                console.warn(
                    `Unable to convert ${entry.url}: ${error.message}`
                );

                process.exitCode = 1;
            }
        }
    }

    if (!Object.keys(coverageMap.data).length) {
        console.log("No coverage data was converted.");
        process.exitCode = 1;
        return;
    }

    // Create the report directory if it does not exist
    await fs.mkdir(istanbulCoverageDir, {
        recursive: true
    });

    const context = createContext({
        dir: istanbulCoverageDir,
        coverageMap
    });

    // Generate terminal, HTML and LCOV reports
    ["text", "html", "lcovonly"].forEach(type => {
        reports.create(type).execute(context);
    });

    // Get the overall coverage results
    const summary = coverageMap.getCoverageSummary().data;

    // Set the minimum required percentage for each coverage metric
    const thresholds = {
        lines: 90,
        statements: 90,
        functions: 90,
        branches: 90
    };

    // Store any metrics that do not meet the minimum requirement
    const belowThreshold = [];

    console.log("\nChecking frontend coverage thresholds (90%)...");

    // Compare each coverage result against its threshold
    for (const [metric, threshold] of Object.entries(thresholds)) {

        const covered = summary[metric].pct;

        // Record the metric if its coverage is too low
        if (covered < threshold) {
            belowThreshold.push(
                `${metric}: ${covered}% (below ${threshold}%)`
            );
        }
    }

    // Fail the coverage check if any metric is below its threshold
    if (belowThreshold.length > 0) {

        console.error("\nX Coverage threshold NOT met:");

        belowThreshold.forEach(message => {
            console.error(` - ${message}`);
        });

        // Return an unsuccessful exit code
        process.exitCode = 1;

    } else {

        // All four coverage metrics meet the minimum requirement
        console.log("\nAll coverage thresholds met.");
    }

    console.log(
        `Coverage report generated in ${istanbulCoverageDir}`
    );
}

convertCoverage().catch(error => {
    console.error(error);
    process.exitCode = 1;
});