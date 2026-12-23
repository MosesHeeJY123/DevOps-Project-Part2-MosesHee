const fs = require("fs").promises;
const path = require("path");
const { createPost } = require("../utils/MosesHeeUtil");

// Mock the file system to avoid modifying actual blog data
jest.mock("fs", () => ({
    promises: {
        readFile: jest.fn(),
        writeFile: jest.fn()
    }
}));

const postsFile = path.join(__dirname, "../utils/posts.json");

const validPost = {
    title: "Learning JavaScript",
    author: "Moses",
    content: "My experience learning JavaScript."
};

describe("Successful Blog Post Creation", () => {

    let res;

    // Reset mocks and prepare fresh test data before each test
    beforeEach(() => {
        jest.resetAllMocks();

        fs.readFile.mockResolvedValue(JSON.stringify([]));
        fs.writeFile.mockResolvedValue();

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
    });

    // Check that a valid blog post is created successfully

    it("should create a blog post with valid data", async () => {
        const req = {
            body: { ...validPost }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(201);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toBe(
            "Blog post created successfully."
        );

        expect(response.post.title).toBe(validPost.title);
        expect(response.post.author).toBe(validPost.author);
        expect(response.post.content).toBe(validPost.content);

        // Check that the post is written to the correct file
        expect(fs.readFile).toHaveBeenCalledWith(
            postsFile,
            "utf8"
        );

        expect(fs.writeFile).toHaveBeenCalledTimes(1);

        expect(fs.writeFile).toHaveBeenCalledWith(
            postsFile,
            expect.any(String),
            "utf8"
        );

        const savedPosts = JSON.parse(
            fs.writeFile.mock.calls[0][1]
        );

        expect(savedPosts).toHaveLength(1);
        expect(savedPosts[0]).toEqual(response.post);
    });

    // Check that unnecessary spaces are removed before saving

    it("should trim input values before saving", async () => {
        const req = {
            body: {
                title: "  Learning JavaScript  ",
                author: "  Moses  ",
                content: "  My experience learning JavaScript.  "
            }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(201);

        const savedPosts = JSON.parse(
            fs.writeFile.mock.calls[0][1]
        );

        expect(savedPosts[0].title).toBe(validPost.title);
        expect(savedPosts[0].author).toBe(validPost.author);
        expect(savedPosts[0].content).toBe(validPost.content);
    });

    // Make sure existing blog posts are not overwritten

    it("should preserve existing posts when creating a new post", async () => {

        const existingPost = {
            postId: "P001",
            title: "Study Tips",
            author: "Alex",
            content: "My study techniques.",
            createdAt: "2026-12-20T00:00:00.000Z",
            updatedAt: null
        };

        fs.readFile.mockResolvedValue(
            JSON.stringify([existingPost])
        );

        const req = {
            body: { ...validPost }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(201);

        const savedPosts = JSON.parse(
            fs.writeFile.mock.calls[0][1]
        );

        expect(savedPosts).toHaveLength(2);
        expect(savedPosts[0]).toEqual(existingPost);
        expect(savedPosts[1].title).toBe(validPost.title);
        expect(savedPosts[1].author).toBe(validPost.author);
        expect(savedPosts[1].content).toBe(validPost.content);
    });

    // Check that the ID and timestamps are generated correctly

    it("should generate post metadata correctly", async () => {
        const req = {
            body: { ...validPost }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(201);

        const response = res.json.mock.calls[0][0];
        const post = response.post;

        // The generated post ID should start with P followed by digits
        expect(post.postId).toMatch(/^P\d+$/);

        // Check that createdAt contains a valid ISO timestamp
        expect(new Date(post.createdAt).toISOString()).toBe(
            post.createdAt
        );

        // A newly created post has not been edited yet
        expect(post.updatedAt).toBeNull();
    });
});


// Test duplicate-post validation using an existing blog post

describe("Duplicate Post Validation", () => {

    let res;

    const existingPost = {
        postId: "P001",
        ...validPost,
        createdAt: "2026-12-20T00:00:00.000Z",
        updatedAt: null
    };

    // Reset mocks and simulate an existing post before each test
    beforeEach(() => {
        jest.resetAllMocks();

        fs.readFile.mockResolvedValue(
            JSON.stringify([existingPost])
        );

        fs.writeFile.mockResolvedValue();

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
    });

    // Prevent another post from being saved with identical details

    it("should reject an identical blog post", async () => {
        const req = {
            body: { ...validPost }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(409);

        expect(res.json).toHaveBeenCalledWith({
            message:
                "A blog post with the same title, author and content already exists."
        });

        // No data should be written when the post is a duplicate
        expect(fs.writeFile).not.toHaveBeenCalled();
    });

    // Extra spaces should not bypass duplicate validation

    it("should reject a duplicate post containing surrounding whitespace", async () => {
        const req = {
            body: {
                title: "  Learning JavaScript  ",
                author: "  Moses  ",
                content: "  My experience learning JavaScript.  "
            }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
        expect(fs.writeFile).not.toHaveBeenCalled();
    });

    // Check the current case-sensitive duplicate comparison

    it("should accept a post when the title differs only by case", async () => {
        const req = {
            body: {
                ...validPost,
                title: validPost.title.toLowerCase()
            }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(201);

        const savedPosts = JSON.parse(
            fs.writeFile.mock.calls[0][1]
        );

        expect(savedPosts).toHaveLength(2);
        expect(savedPosts[0]).toEqual(existingPost);

        expect(savedPosts[1].title).toBe(
            validPost.title.toLowerCase()
        );
    });

    // Different students should be able to submit similar posts

    it("should accept a post with a different author", async () => {
        const req = {
            body: {
                ...validPost,
                author: "Jade"
            }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(201);

        const savedPosts = JSON.parse(
            fs.writeFile.mock.calls[0][1]
        );

        expect(savedPosts).toHaveLength(2);
        expect(savedPosts[0]).toEqual(existingPost);
        expect(savedPosts[1].author).toBe("Jade");
    });

    // A post should not be considered a duplicate if its content differs

    it("should accept a post with different content", async () => {
        const req = {
            body: {
                ...validPost,
                content: "More JavaScript learning experiences."
            }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(201);

        const savedPosts = JSON.parse(
            fs.writeFile.mock.calls[0][1]
        );

        expect(savedPosts).toHaveLength(2);
        expect(savedPosts[0]).toEqual(existingPost);

        expect(savedPosts[1].content).toBe(
            "More JavaScript learning experiences."
        );
    });
});


// Test how the backend handles invalid data and storage errors

describe("Error Handling and Recovery", () => {

    let res;
    let consoleErrorMock;

    beforeEach(() => {
        jest.resetAllMocks();

        fs.readFile.mockResolvedValue(JSON.stringify([]));
        fs.writeFile.mockResolvedValue();

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };

        // Hide expected error logs to keep test output readable
        consoleErrorMock = jest.spyOn(console, "error")
            .mockImplementation(() => {});
    });

    // Restore normal console logging after each test
    afterEach(() => {
        consoleErrorMock.mockRestore();
    });

    // Invalid inputs should be rejected before accessing storage

    it("should reject invalid post data before reading or writing files", async () => {
        const req = {
            body: {
                ...validPost,
                title: ""
            }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(400);

        expect(res.json).toHaveBeenCalledWith({
            message:
                "title is required and must be a non-empty string"
        });

        expect(fs.readFile).not.toHaveBeenCalled();
        expect(fs.writeFile).not.toHaveBeenCalled();
    });

    // Simulate a missing posts.json file during first-time setup

    it("should create a post when the storage file does not exist", async () => {
        const error = new Error("File not found");
        error.code = "ENOENT";

        fs.readFile.mockRejectedValue(error);

        const req = {
            body: { ...validPost }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(201);
        expect(fs.writeFile).toHaveBeenCalledTimes(1);

        const savedPosts = JSON.parse(
            fs.writeFile.mock.calls[0][1]
        );

        expect(savedPosts).toHaveLength(1);
        expect(savedPosts[0].title).toBe(validPost.title);
        expect(savedPosts[0].author).toBe(validPost.author);
        expect(savedPosts[0].content).toBe(validPost.content);
    });

    // Check how the backend handles corrupted JSON data

    it("should return 500 when stored JSON is malformed", async () => {
        fs.readFile.mockResolvedValue("Invalid JSON data");

        const req = {
            body: { ...validPost }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            message: "Unable to create blog post."
        });

        expect(fs.writeFile).not.toHaveBeenCalled();
        expect(consoleErrorMock).toHaveBeenCalled();
    });

    // Valid JSON must still contain the expected array structure

    it("should return 500 when stored data is not an array", async () => {
        fs.readFile.mockResolvedValue(
            JSON.stringify({ title: "Invalid data structure" })
        );

        const req = {
            body: { ...validPost }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            message: "Unable to create blog post."
        });

        expect(fs.writeFile).not.toHaveBeenCalled();
        expect(consoleErrorMock).toHaveBeenCalled();
    });

    // Simulate a file reading error such as missing permissions

    it("should return 500 when reading the storage file fails", async () => {
        const error = new Error("Permission denied");
        error.code = "EACCES";

        fs.readFile.mockRejectedValue(error);

        const req = {
            body: { ...validPost }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            message: "Unable to create blog post."
        });

        expect(fs.writeFile).not.toHaveBeenCalled();
        expect(consoleErrorMock).toHaveBeenCalled();
    });

    // Simulate a failure while writing the new post to storage

    it("should return 500 when writing the storage file fails", async () => {
        fs.writeFile.mockRejectedValue(
            new Error("Unable to write file")
        );

        const req = {
            body: { ...validPost }
        };

        await createPost(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            message: "Unable to create blog post."
        });

        expect(fs.writeFile).toHaveBeenCalledTimes(1);
        expect(consoleErrorMock).toHaveBeenCalled();
    });
});