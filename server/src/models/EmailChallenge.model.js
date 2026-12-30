import mongoose, { Schema } from "mongoose";

const emailChallengeSchema = new Schema(
  {
    _id: {
      type: String,
      required: true,
    },

    nonce: {
      type: String,
      required: true,
    },

    digest: {
      type: String,
    },

    remaining: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    resendAt: {
      type: Date,
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
      expires: 0,
    },
  },
  {
    versionKey: false,
  }
);

export const EmailChallenge = mongoose.model(
  "EmailChallenge",
  emailChallengeSchema
);
