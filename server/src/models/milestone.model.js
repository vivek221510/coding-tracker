import mongoose from "mongoose";

const milestoneSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    codeforcesGoal: {
      type: Number,
      default: 0,
      min: 0,
    },

    leetcodeGoal: {
      type: Number,
      default: 0,
      min: 0,
    },

    problemsGoal: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

export const Milestone = mongoose.model("Milestone", milestoneSchema);
