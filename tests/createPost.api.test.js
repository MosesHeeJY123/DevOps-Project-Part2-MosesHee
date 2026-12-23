const request = require("supertest");
const fs = require("fs");
const path = require("path");
const os = require("os");

// Create a temporary directory for API test data
const testDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "campusblog-api-")
);

const testPostsFile = path.join(testDirectory, "posts.json");

// Save the original environment variable
const originalPostsFile = process.env.CAMPUSBLOG_POSTS_FILE;

// Make the backend use test data instead of live blog data
process.env.CAMPUSBLOG_POSTS_FILE = testPostsFile;

// Import the app after setting the test storage path
const app = require("../index");

const validPost = {
    title: "Learning JavaScript",
    author: "Moses",
    content: "My experience learning JavaScript."
};

// Reset the test JSON file before each test
beforeEach(() => {
    fs.rmSync(testPostsFile, {
        recursive: true,
        force: true
    });

    fs.writeFileSync(
        testPostsFile,
        JSON.stringify([]),
        "utf8"
    );
});

// Remove temporary test data and restore the original configuration
afterAll(() => {
    fs.rmSync(testDirectory, {
        recursive: true,
        force: true
    });

    if (originalPostsFile === undefined) {
        delete process.env.CAMPUSBLOG_POSTS_FILE;
    } else {
        process.env.CAMPUSBLOG_POSTS_FILE = originalPostsFile;
    }
});

describe("Successful API Requests", () => {

    // Check that the API creates and saves a valid blog post

    it("POST /posts should create a valid blog post", async () => {
        const response = await request(app)
            .post("/posts")
            .send(validPost);

        expect(response.status).toBe(201);

        expect(response.body.message).toBe(
            "Blog post created successfully."
        );

        expect(response.body.post.title).toBe(validPost.title);
        expect(response.body.post.author).toBe(validPost.author);
        expect(response.body.post.content).toBe(validPost.content);

        // Check the generated post metadata
        expect(response.body.post.postId).toMatch(/^P\d+$/);
        expect(response.body.post.createdAt).toBeDefined();
        expect(response.body.post.updatedAt).toBeNull();

        // Read the test file to verify that the post was actually saved
        const savedPosts = JSON.parse(
            fs.readFileSync(testPostsFile, "utf8")
        );

        expect(savedPosts).toHaveLength(1);
        expect(savedPosts[0]).toEqual(response.body.post);
    });

    // Check that inputs at the exact character limits are accepted

    it("POST /posts should accept valid boundary values", async () => {
        const data = {
            title: "A".repeat(100),
            author: "B".repeat(50),
            content: "C".repeat(5000)
        };

        const response = await request(app)
            .post("/posts")
            .send(data);

        expect(response.status).toBe(201);

        expect(response.body.post.title.length).toBe(100);
        expect(response.body.post.author.length).toBe(50);
        expect(response.body.post.content.length).toBe(5000);

        const savedPosts = JSON.parse(
            fs.readFileSync(testPostsFile, "utf8")
        );

        expect(savedPosts).toHaveLength(1);
        expect(savedPosts[0]).toEqual(response.body.post);
    });

    // Check that inputs are trimmed and existing posts are preserved

    it("POST /posts should trim input and preserve existing posts", async () => {

        const existingPost = {
            postId: "P001",
            title: "Study Tips",
            author: "Alex",
            content: "My study techniques.",
            createdAt: "2026-12-20T00:00:00.000Z",
            updatedAt: null
        };

        // Set up an existing post before sending the request
        fs.writeFileSync(
            testPostsFile,
            JSON.stringify([existingPost]),
            "utf8"
        );

        const data = {
            title: "  Learning JavaScript  ",
            author: "  Moses  ",
            content: "  My experience learning JavaScript.  "
        };

        const response = await request(app)
            .post("/posts")
            .send(data);

        expect(response.status).toBe(201);

        expect(response.body.post.title).toBe(validPost.title);
        expect(response.body.post.author).toBe(validPost.author);
        expect(response.body.post.content).toBe(validPost.content);

        const savedPosts = JSON.parse(
            fs.readFileSync(testPostsFile, "utf8")
        );

        expect(savedPosts).toHaveLength(2);
        expect(savedPosts[0]).toEqual(existingPost);
        expect(savedPosts[1]).toEqual(response.body.post);
    });
});