import { Milestone } from "../models/milestone.model.js";

export const getMilestones = async (req, res) => {
  try {
    const userId = req.user._id;

    const milestone = await Milestone.findOne({
      user: userId,
    });

    return res.status(200).json({
      success: true,
      data: milestone || {
        codeforcesGoal: 0,
        leetcodeGoal: 0,
        problemsGoal: 0,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch milestones",
    });
  }
};

export const updateMilestone = async (req, res) => {
  try {
    const userId = req.user._id;
    const { goalType, goalValue } = req.body;

    const allowedTypes = ["codeforces", "leetcode", "problems"];

    if (!allowedTypes.includes(goalType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid goal type",
      });
    }

    if (!Number.isInteger(goalValue) || goalValue <= 0) {
      return res.status(400).json({
        success: false,
        message: "Goal must be a positive integer",
      });
    }

    const milestone = await Milestone.findOneAndUpdate(
      { user: userId },
      {
        $set: {
          [`${goalType}Goal`]: goalValue,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Milestone saved successfully",
      data: milestone,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to save milestone",
    });
  }
};
