const Post = require("../models/Post");

// Reuse valid post data for the different test cases
const validPost = {
    title: "Learning JavaScript",
    author: "Moses",
    content: "My experience learning JavaScript."
};

describe("Post Model Validation", () => {

    // Check that a normal blog post passes validation

    it("should accept valid post data", () => {
        const result = Post.validateCreate(validPost);

        expect(result.valid).toBe(true);
    });

    // Check that invalid request body formats are rejected

    it("should reject a null request body", () => {
        const result = Post.validateCreate(null);

        expect(result.valid).toBe(false);
        expect(result.message).toBe("Invalid request body");
    });

    it("should reject an array request body", () => {
        const result = Post.validateCreate([]);

        expect(result.valid).toBe(false);
        expect(result.message).toBe("Invalid request body");
    });

    it("should reject a non-object request body", () => {
        const result = Post.validateCreate("Invalid data");

        expect(result.valid).toBe(false);
        expect(result.message).toBe("Invalid request body");
    });

    // Make sure each required field is checked individually

    it("should reject a missing title", () => {
        // Copy the valid data before removing a field
        const data = { ...validPost };
        delete data.title;

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(false);
        expect(result.message).toBe(
            "title is required and must be a non-empty string"
        );
    });

    it("should reject a missing author", () => {
        const data = { ...validPost };
        delete data.author;

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(false);
        expect(result.message).toBe(
            "author is required and must be a non-empty string"
        );
    });

    it("should reject missing content", () => {
        const data = { ...validPost };
        delete data.content;

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(false);
        expect(result.message).toBe(
            "content is required and must be a non-empty string"
        );
    });

    // Prevent users from submitting empty or blank fields

    it("should reject empty input", () => {
        const data = {
            ...validPost,
            title: ""
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(false);
        expect(result.message).toBe(
            "title is required and must be a non-empty string"
        );
    });

    it("should reject whitespace-only input", () => {
        const data = {
            ...validPost,
            content: "   "
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(false);
        expect(result.message).toBe(
            "content is required and must be a non-empty string"
        );
    });

    // Check that all three inputs must be strings

    it("should reject a non-string title", () => {
        const data = {
            ...validPost,
            title: 123
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(false);
        expect(result.message).toBe(
            "title is required and must be a non-empty string"
        );
    });

    it("should reject a non-string author", () => {
        const data = {
            ...validPost,
            author: ["Moses"]
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(false);
        expect(result.message).toBe(
            "author is required and must be a non-empty string"
        );
    });

    it("should reject non-string content", () => {
        const data = {
            ...validPost,
            content: { text: "Example content" }
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(false);
        expect(result.message).toBe(
            "content is required and must be a non-empty string"
        );
    });

    // Prevent extra fields from being submitted through the API

    it("should reject unexpected request fields", () => {
        // Simulate a user submitting their own post ID
        const data = {
            ...validPost,
            postId: "P999"
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(false);
        expect(result.message).toBe(
            "Unexpected fields: postId"
        );
    });

    // Check that inputs at the exact character limits are accepted

    it("should accept a title of exactly 100 characters", () => {
        const data = {
            ...validPost,
            title: "A".repeat(100)
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(true);
    });

    it("should accept an author of exactly 50 characters", () => {
        const data = {
            ...validPost,
            author: "A".repeat(50)
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(true);
    });

    it("should accept content of exactly 5000 characters", () => {
        const data = {
            ...validPost,
            content: "A".repeat(5000)
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(true);
    });

    // Check that inputs one character above the limits are rejected

    it("should reject a title exceeding 100 characters", () => {
        const data = {
            ...validPost,
            title: "A".repeat(101)
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(false);
        expect(result.message).toBe(
            "title must not exceed 100 characters"
        );
    });

    it("should reject an author exceeding 50 characters", () => {
        const data = {
            ...validPost,
            author: "A".repeat(51)
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(false);
        expect(result.message).toBe(
            "author must not exceed 50 characters"
        );
    });

    it("should reject content exceeding 5000 characters", () => {
        const data = {
            ...validPost,
            content: "A".repeat(5001)
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(false);
        expect(result.message).toBe(
            "content must not exceed 5000 characters"
        );
    });

    // Make sure valid text with extra spaces is still accepted

    it("should accept valid input containing surrounding whitespace", () => {
        const data = {
            title: "  Learning JavaScript  ",
            author: "  Moses  ",
            content: "  My learning experience  "
        };

        const result = Post.validateCreate(data);

        expect(result.valid).toBe(true);
    });
});

// Check that the Post model assigns its properties correctly

describe("Post Model Constructor", () => {

    it("should create a post with the correct properties", () => {
        const post = new Post(
            "P001",
            validPost.title,
            validPost.author,
            validPost.content,
            "2026-12-23T00:00:00.000Z"
        );

        // updatedAt should be null because the post has not been edited
        expect(post).toEqual({
            postId: "P001",
            title: validPost.title,
            author: validPost.author,
            content: validPost.content,
            createdAt: "2026-12-23T00:00:00.000Z",
            updatedAt: null
        });
    });

    it("should preserve a provided updatedAt timestamp", () => {
        // Check that an existing update timestamp is not overwritten
        const post = new Post(
            "P001",
            validPost.title,
            validPost.author,
            validPost.content,
            "2026-12-23T00:00:00.000Z",
            "2026-12-23T01:00:00.000Z"
        );

        expect(post.updatedAt).toBe(
            "2026-12-23T01:00:00.000Z"
        );
    });
});