-- Create the missing anonymous_meme_likes table
CREATE TABLE IF NOT EXISTS anonymous_meme_likes (
    id SERIAL PRIMARY KEY,
    meme_id UUID NOT NULL,
    anonymous_id VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (meme_id) REFERENCES memes(meme_id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_anonymous_meme_likes_meme_id ON anonymous_meme_likes(meme_id);
CREATE INDEX IF NOT EXISTS idx_anonymous_meme_likes_anonymous_id ON anonymous_meme_likes(anonymous_id);
CREATE INDEX IF NOT EXISTS idx_anonymous_meme_likes_created_at ON anonymous_meme_likes(created_at);

-- Add unique constraint to prevent duplicate likes from same anonymous user
CREATE UNIQUE INDEX IF NOT EXISTS idx_anonymous_meme_likes_unique ON anonymous_meme_likes(meme_id, anonymous_id);
