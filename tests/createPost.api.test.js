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


// Test invalid requests sent directly to the API

describe("API Input Validation", () => {

    const existingPost = {
        postId: "P001",
        title: "Study Tips",
        author: "Alex",
        content: "My study techniques.",
        createdAt: "2026-12-20T00:00:00.000Z",
        updatedAt: null
    };

    // Start each test with an existing blog post
    beforeEach(() => {
        fs.writeFileSync(
            testPostsFile,
            JSON.stringify([existingPost]),
            "utf8"
        );
    });

    // Check that rejected requests do not modify stored data
    function expectStorageUnchanged() {
        const savedPosts = JSON.parse(
            fs.readFileSync(testPostsFile, "utf8")
        );

        expect(savedPosts).toEqual([existingPost]);
    }

    // Check that empty requests are rejected

    it("POST /posts should reject an empty request body", async () => {
        const response = await request(app)
            .post("/posts")
            .send({});

        expect(response.status).toBe(400);

        expect(response.body.message).toBe(
            "title is required and must be a non-empty string"
        );

        expectStorageUnchanged();
    });

    // Check that individual required fields cannot be omitted

    it("POST /posts should reject a missing author", async () => {
        const data = { ...validPost };
        delete data.author;

        const response = await request(app)
            .post("/posts")
            .send(data);

        expect(response.status).toBe(400);

        expect(response.body.message).toBe(
            "author is required and must be a non-empty string"
        );

        expectStorageUnchanged();
    });

    // Whitespace-only content should not pass backend validation

    it("POST /posts should reject whitespace-only content", async () => {
        const data = {
            ...validPost,
            content: "   "
        };

        const response = await request(app)
            .post("/posts")
            .send(data);

        expect(response.status).toBe(400);

        expect(response.body.message).toBe(
            "content is required and must be a non-empty string"
        );

        expectStorageUnchanged();
    });

    // Check that users cannot submit numerical values as titles

    it("POST /posts should reject an invalid title data type", async () => {
        const data = {
            ...validPost,
            title: 123
        };

        const response = await request(app)
            .post("/posts")
            .send(data);

        expect(response.status).toBe(400);

        expect(response.body.message).toBe(
            "title is required and must be a non-empty string"
        );

        expectStorageUnchanged();
    });

    // Prevent users from submitting additional properties through the API

    it("POST /posts should reject unexpected request fields", async () => {
        const data = {
            ...validPost,
            postId: "P999"
        };

        const response = await request(app)
            .post("/posts")
            .send(data);

        expect(response.status).toBe(400);

        expect(response.body.message).toBe(
            "Unexpected fields: postId"
        );

        expectStorageUnchanged();
    });

    // Check that the API rejects an invalid request structure

    it("POST /posts should reject an array request body", async () => {
        const response = await request(app)
            .post("/posts")
            .send([validPost]);

        expect(response.status).toBe(400);

        expect(response.body.message).toBe(
            "Invalid request body"
        );

        expectStorageUnchanged();
    });

    // Check that title limits are enforced at API level

    it("POST /posts should reject a title exceeding 100 characters", async () => {
        const data = {
            ...validPost,
            title: "A".repeat(101)
        };

        const response = await request(app)
            .post("/posts")
            .send(data);

        expect(response.status).toBe(400);

        expect(response.body.message).toBe(
            "title must not exceed 100 characters"
        );

        expectStorageUnchanged();
    });

    // Check that author limits are enforced at API level

    it("POST /posts should reject an author exceeding 50 characters", async () => {
        const data = {
            ...validPost,
            author: "A".repeat(51)
        };

        const response = await request(app)
            .post("/posts")
            .send(data);

        expect(response.status).toBe(400);

        expect(response.body.message).toBe(
            "author must not exceed 50 characters"
        );

        expectStorageUnchanged();
    });

    // Check that content limits are enforced at API level

    it("POST /posts should reject content exceeding 5000 characters", async () => {
        const data = {
            ...validPost,
            content: "A".repeat(5001)
        };

        const response = await request(app)
            .post("/posts")
            .send(data);

        expect(response.status).toBe(400);

        expect(response.body.message).toBe(
            "content must not exceed 5000 characters"
        );

        expectStorageUnchanged();
    });

    // Check how Express handles malformed JSON requests

    it("POST /posts should reject malformed JSON", async () => {
        const response = await request(app)
            .post("/posts")
            .set("Content-Type", "application/json")
            .send('{"title":');

        expect(response.status).toBe(400);
        expectStorageUnchanged();
    });
});


// Test duplicate post submissions through the API

describe("API Duplicate Post Validation", () => {

    // Check that submitting the same post twice does not create a duplicate

    it("POST /posts should reject a duplicate blog post", async () => {

        // Create the first blog post
        const firstResponse = await request(app)
            .post("/posts")
            .send(validPost);

        expect(firstResponse.status).toBe(201);

        // Submit the same blog post again
        const duplicateResponse = await request(app)
            .post("/posts")
            .send(validPost);

        expect(duplicateResponse.status).toBe(409);

        expect(duplicateResponse.body.message).toBe(
            "A blog post with the same title, author and content already exists."
        );

        // Make sure only the original post remains in the JSON file
        const savedPosts = JSON.parse(
            fs.readFileSync(testPostsFile, "utf8")
        );

        expect(savedPosts).toHaveLength(1);
        expect(savedPosts[0]).toEqual(firstResponse.body.post);
    });
});


// Test how the API handles storage errors and recovery

describe("API Error Handling and Recovery", () => {

    let consoleErrorSpy;

    // Prevent expected error messages from cluttering the test results
    beforeEach(() => {
        consoleErrorSpy = jest.spyOn(console, "error")
            .mockImplementation(() => {});
    });

    // Restore mocked functions after each test
    afterEach(() => {
        jest.restoreAllMocks();
    });

    // Check that corrupted JSON does not cause existing data to be overwritten

    it("POST /posts should handle malformed JSON in the storage file", async () => {

        const corruptedData = "{ invalid JSON";

        fs.writeFileSync(
            testPostsFile,
            corruptedData,
            "utf8"
        );

        const response = await request(app)
            .post("/posts")
            .send(validPost);

        expect(response.status).toBe(500);

        expect(response.body.message).toBe(
            "Unable to create blog post."
        );

        // Check that the corrupted file has not been overwritten
        expect(
            fs.readFileSync(testPostsFile, "utf8")
        ).toBe(corruptedData);

        expect(consoleErrorSpy).toHaveBeenCalled();
    });

    // Check that stored blog posts must be structured as an array

    it("POST /posts should reject a non-array JSON structure", async () => {

        const invalidData = {
            title: "Incorrect storage structure"
        };

        fs.writeFileSync(
            testPostsFile,
            JSON.stringify(invalidData),
            "utf8"
        );

        const response = await request(app)
            .post("/posts")
            .send(validPost);

        expect(response.status).toBe(500);

        expect(response.body.message).toBe(
            "Unable to create blog post."
        );

        const savedData = JSON.parse(
            fs.readFileSync(testPostsFile, "utf8")
        );

        expect(savedData).toEqual(invalidData);
        expect(consoleErrorSpy).toHaveBeenCalled();
    });

    // Replace the test file with a directory to trigger a reading error

    it("POST /posts should handle a file reading failure", async () => {

        fs.rmSync(testPostsFile);
        fs.mkdirSync(testPostsFile);

        const response = await request(app)
            .post("/posts")
            .send(validPost);

        expect(response.status).toBe(500);

        expect(response.body.message).toBe(
            "Unable to create blog post."
        );

        // Check that the directory was not overwritten
        expect(
            fs.statSync(testPostsFile).isDirectory()
        ).toBe(true);

        expect(consoleErrorSpy).toHaveBeenCalled();
    });

    // Simulate a writing failure while protecting existing blog data

    it("POST /posts should handle a file writing failure", async () => {

        const existingPost = {
            postId: "P001",
            title: "Study Tips",
            author: "Alex",
            content: "My study techniques.",
            createdAt: "2026-12-20T00:00:00.000Z",
            updatedAt: null
        };

        fs.writeFileSync(
            testPostsFile,
            JSON.stringify([existingPost]),
            "utf8"
        );

        // Simulate an unexpected error when saving the post
        const writeFileSpy = jest.spyOn(fs.promises, "writeFile")
            .mockRejectedValueOnce(
                new Error("Simulated file writing failure")
            );

        const response = await request(app)
            .post("/posts")
            .send(validPost);

        expect(response.status).toBe(500);

        expect(response.body.message).toBe(
            "Unable to create blog post."
        );

        expect(writeFileSpy).toHaveBeenCalled();

        // Make sure the original blog post remains unchanged
        const savedPosts = JSON.parse(
            fs.readFileSync(testPostsFile, "utf8")
        );

        expect(savedPosts).toEqual([existingPost]);
        expect(consoleErrorSpy).toHaveBeenCalled();
    });

    // Check that the application can recreate a missing storage file

    it("POST /posts should recover when the storage file is missing", async () => {

        fs.rmSync(testPostsFile);

        expect(fs.existsSync(testPostsFile)).toBe(false);

        const response = await request(app)
            .post("/posts")
            .send(validPost);

        expect(response.status).toBe(201);

        expect(response.body.message).toBe(
            "Blog post created successfully."
        );

        // Check that the missing file has been recreated
        expect(fs.existsSync(testPostsFile)).toBe(true);

        const savedPosts = JSON.parse(
            fs.readFileSync(testPostsFile, "utf8")
        );

        expect(savedPosts).toHaveLength(1);
        expect(savedPosts[0]).toEqual(response.body.post);
    });
});