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