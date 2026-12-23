const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");

// Use separate test data instead of live blog posts
const testDirectory = path.join(__dirname, ".test-data");
const testPostsFile = path.join(testDirectory, "posts.json");

const validPost = {
    title: "Learning JavaScript",
    author: "Moses",
    content: "My experience learning JavaScript."
};

// Create fresh test data before each test
test.beforeEach(async ({ page }) => {

    fs.mkdirSync(testDirectory, {
        recursive: true
    });

    fs.writeFileSync(
        testPostsFile,
        JSON.stringify([]),
        "utf8"
    );

    // Open the CampusBlog homepage
    await page.goto("/");
});

// Remove the test JSON file after testing
test.afterAll(() => {
    fs.rmSync(testPostsFile, {
        force: true
    });
});

test.describe("Successful Frontend Workflows", () => {

    // Check that users can access the Create Post form

    test("should open the Create Post form", async ({ page }) => {

        await expect(
            page.locator("#home-view")
        ).toBeVisible();

        await page.locator("#create-post-btn").click();

        await expect(
            page.locator("#create-post-view")
        ).toBeVisible();

        await expect(
            page.locator("#post-title")
        ).toBeVisible();

        await expect(
            page.locator("#post-author")
        ).toBeVisible();

        await expect(
            page.locator("#post-content")
        ).toBeVisible();

        await expect(
            page.locator("#submit-post-btn")
        ).toBeEnabled();
    });

    // Check the complete workflow from creating to displaying a blog post

    test("should successfully publish a blog post", async ({ page }) => {

        await page.locator("#create-post-btn").click();

        await page.locator("#post-title").fill(validPost.title);
        await page.locator("#post-author").fill(validPost.author);
        await page.locator("#post-content").fill(validPost.content);

        await page.locator("#submit-post-btn").click();

        // Check that the user returns to the homepage
        await expect(
            page.locator("#home-view")
        ).toBeVisible();

        await expect(
            page.locator("#create-post-view")
        ).toBeHidden();

        // Check that the newly created post appears on the homepage
        const blogCard = page.locator(".blog-card").filter({
            hasText: validPost.title
        });

        await expect(blogCard).toBeVisible();
        await expect(blogCard).toContainText(validPost.title);
        await expect(blogCard).toContainText(validPost.author);
        await expect(blogCard).toContainText(validPost.content);

        // Check that the post was actually saved
        const savedPosts = JSON.parse(
            fs.readFileSync(testPostsFile, "utf8")
        );

        expect(savedPosts).toHaveLength(1);
        expect(savedPosts[0].title).toBe(validPost.title);
        expect(savedPosts[0].author).toBe(validPost.author);
        expect(savedPosts[0].content).toBe(validPost.content);

        // Reload the page to check that the post is still available
        await page.reload();

        await expect(blogCard).toBeVisible();
    });

    // Check that cancelling the form does not publish a blog post

    test("should cancel blog post creation without saving", async ({ page }) => {

        await page.locator("#create-post-btn").click();

        await page.locator("#post-title").fill(validPost.title);
        await page.locator("#post-author").fill(validPost.author);
        await page.locator("#post-content").fill(validPost.content);

        await page.locator("#cancel-create-btn").click();

        await expect(
            page.locator("#home-view")
        ).toBeVisible();

        await expect(
            page.locator("#create-post-view")
        ).toBeHidden();

        // Make sure the cancelled post was not saved
        const savedPosts = JSON.parse(
            fs.readFileSync(testPostsFile, "utf8")
        );

        expect(savedPosts).toHaveLength(0);
    });

    // Check that the back button returns users to the homepage

    test("should return to the homepage using the back button", async ({ page }) => {

        await page.locator("#create-post-btn").click();

        await page.locator("#post-title").fill(validPost.title);

        await page.locator("#create-back-btn").click();

        await expect(
            page.locator("#home-view")
        ).toBeVisible();

        await expect(
            page.locator("#create-post-view")
        ).toBeHidden();

        // Make sure navigating back does not save incomplete data
        const savedPosts = JSON.parse(
            fs.readFileSync(testPostsFile, "utf8")
        );

        expect(savedPosts).toHaveLength(0);
    });
});