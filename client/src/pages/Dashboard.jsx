import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

function Dashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState("");

  const [goalType, setGoalType] = useState("codeforces");
  const [goalValue, setGoalValue] = useState(0);

  const [milestones, setMilestones] = useState({
    codeforcesGoal: 0,
    leetcodeGoal: 0,
    problemsGoal: 0,
  });

  const [syncing, setSyncing] = useState(null);
  const [syncError, setSyncError] = useState("");

  const [loadingGoals, setLoadingGoals] = useState(true);
  const [savingGoal, setSavingGoal] = useState(false);
  const [goalError, setGoalError] = useState("");

  const handleGoalChange = e => {
    const value = e.target.value;

    setGoalType(value);

    setGoalValue(milestones[`${value}Goal`] || 0);

    setGoalError("");
  };

  const saveGoal = async () => {
    if (!Number.isInteger(goalValue) || goalValue <= 0) {
      setGoalError("Enter a valid positive goal");
      return;
    }

    setGoalError("");
    setSavingGoal(true);

    try {
      const response = await api.patch("/milestones/me", {
        goalType,
        goalValue,
      });

      setMilestones(response.data.data);
    } catch (error) {
      setGoalError(error.response?.data?.message || "Failed to save goal");
    } finally {
      setSavingGoal(false);
    }
  };

  const fetchMilestones = async () => {
    try {
      const response = await api.get("/milestones/me");

      const data = response.data.data;

      setMilestones(data);
      setGoalValue(data.codeforcesGoal || 0);
    } catch (error) {
      setGoalError(
        error.response?.data?.message || "Failed to fetch milestones"
      );
    } finally {
      setLoadingGoals(false);
    }
  };

  const fetchStats = async (showLoading = true) => {
    if (showLoading) {
      setLoadingStats(true);
      setStatsError("");
    }

    try {
      const response = await api.get("/stats/me");

      setStats(response.data.data);
    } catch (error) {
      if (!showLoading) {
        throw error;
      }

      if (error.response?.status === 404) {
        setStats(null);
      } else {
        setStatsError(
          error.response?.data?.message || "Failed to fetch statistics"
        );
      }
    } finally {
      if (showLoading) {
        setLoadingStats(false);
      }
    }
  };

  const syncPlatform = async platform => {
    setSyncing(platform);
    setSyncError("");

    try {
      await api.post(`/stats/sync/${platform}`);

      await fetchStats(false);
    } catch (error) {
      setSyncError(
        error.response?.data?.message || "Failed to synchronize statistics"
      );
    } finally {
      setSyncing(null);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchMilestones();
  }, []);

  if (loadingStats || statsError) {
    return (
      <>
        <Navbar />

        <div
          className="
          min-h-screen
          bg-zinc-950
          text-white
          flex
          flex-col
          items-center
          justify-center
          gap-4
        "
        >
          {loadingStats ? (
            <p>Loading statistics...</p>
          ) : (
            <>
              <p className="text-red-400">{statsError}</p>

              <button
                onClick={() => fetchStats()}
                className="
                bg-violet-600
                px-5
                py-3
                rounded-xl
              "
              >
                Retry
              </button>
            </>
          )}
        </div>
      </>
    );
  }
  if (!stats) {
    return (
      <>
        <Navbar />

        <div
          className="
            min-h-screen
            bg-zinc-950
            text-white
            flex
            items-center
            justify-center
            px-6
          "
        >
          <div
            className="
              max-w-xl
              w-full
              bg-zinc-900
              border
              border-zinc-800
              rounded-3xl
              p-10
              text-center
            "
          >
            <div className="text-6xl mb-6">🚀</div>

            <h1 className="text-4xl font-bold">Welcome to CodingTracker</h1>

            <p className="text-zinc-400 mt-4">
              Connect your coding profiles to unlock your dashboard, track
              contests and compare with your squad.
            </p>

            <button
              onClick={() => navigate("/profile-link")}
              className="
                mt-8
                bg-violet-600
                hover:bg-violet-700
                px-8
                py-3
                rounded-xl
                font-medium
              "
            >
              Link Profiles
            </button>
          </div>
        </div>
      </>
    );
  }

  const currentValue =
    goalType === "codeforces"
      ? stats.codeforcesRating || 0
      : goalType === "leetcode"
        ? Math.round(stats.leetcodeContestRating || 0)
        : (stats.leetcodeSolved || 0) + (stats.codeforcesSolved || 0);

  const savedGoal = milestones[`${goalType}Goal`] || 0;

  const progress =
    savedGoal > 0 ? Math.min((currentValue / savedGoal) * 100, 100) : 0;

  const hasGoal = savedGoal > 0;

  return (
    <div
      className="
        min-h-screen
        bg-zinc-950
        text-zinc-100
        px-1
        py-1
      "
    >
      <Navbar />

      <div className="flex-1">
        {/* Header */}

        <div className="mb-10">
          <p
            className="
              text-violet-500
              text-xs
              font-medium
              tracking-[0.25em]
              uppercase
            "
          >
            Competitive Programming Dashboard
          </p>

          <h1 className="text-5xl font-bold mt-3">Track. Improve. Repeat.</h1>

          <p className="text-zinc-400 mt-4 max-w-2xl">
            Monitor your coding journey across platforms and stay focused on
            your next milestone.
          </p>
        </div>

        {/* Top Metrics */}

        <div
          className="
            grid
            grid-cols-2
            lg:grid-cols-4
            gap-4
            mb-8
          "
        >
          <div
            className="
              bg-zinc-900
              border
              border-zinc-800
              rounded-2xl
              p-5
              hover:border-violet-500
              transition-all
            "
          >
            <h2 className="text-4xl font-bold">
              {(stats.leetcodeSolved || 0) + (stats.codeforcesSolved || 0)}
            </h2>

            <p className="text-zinc-400 mt-2">Total Solved</p>
          </div>

          <div
            className="
              bg-zinc-900
              border
              border-zinc-800
              rounded-2xl
              p-5
              hover:border-violet-500
              transition-all
            "
          >
            <h2 className="text-4xl font-bold">
              {Math.round(stats.leetcodeContestRating || 0)}
            </h2>

            <p className="text-zinc-400 mt-2">LeetCode Rating</p>
          </div>

          <div
            className="
              bg-zinc-900
              border
              border-zinc-800
              rounded-2xl
              p-5
              hover:border-violet-500
              transition-all
            "
          >
            <h2 className="text-4xl font-bold">
              {stats.codeforcesRating || 0}
            </h2>

            <p className="text-zinc-400 mt-2">Codeforces Rating</p>
          </div>

          <div
            className="
              bg-zinc-900
              border
              border-zinc-800
              rounded-2xl
              p-5
              hover:border-violet-500
              transition-all
            "
          >
            <h2 className="text-4xl font-bold">
              {(stats.leetcodeTotalContests || 0) +
                (stats.codeforcesTotalContests || 0)}
            </h2>

            <p className="text-zinc-400 mt-2">Contests</p>
          </div>
        </div>

        {/* Platform Cards */}

        <div className="grid lg:grid-cols-2 gap-6 mb-8">
          {/* LeetCode Card */}

          <div
            className="
              bg-zinc-900
              border
              border-zinc-800
              rounded-2xl
              p-6
              hover:border-violet-500
              transition-all
            "
          >
            <h2 className="text-2xl font-semibold mb-6">LeetCode</h2>

            <div className="grid grid-cols-3 gap-4 mb-6">
              <div>
                <h3 className="text-3xl font-bold">
                  {stats.leetcodeEasySolved || 0}
                </h3>

                <p className="text-zinc-400 text-sm">Easy</p>
              </div>

              <div>
                <h3 className="text-3xl font-bold">
                  {stats.leetcodeMediumSolved || 0}
                </h3>

                <p className="text-zinc-400 text-sm">Medium</p>
              </div>

              <div>
                <h3 className="text-3xl font-bold">
                  {stats.leetcodeHardSolved || 0}
                </h3>

                <p className="text-zinc-400 text-sm">Hard</p>
              </div>
            </div>

            <div className="space-y-2 text-zinc-300">
              <p>Rating: {Math.round(stats.leetcodeContestRating || 0)}</p>

              <p>Max Rating: {Math.round(stats.leetcodeMaxRating || 0)}</p>
            </div>
          </div>

          {/* Codeforces Card */}

          <div
            className="
              bg-zinc-900
              border
              border-zinc-800
              rounded-2xl
              p-6
              hover:border-violet-500
              transition-all
            "
          >
            <h2 className="text-2xl font-semibold mb-6">Codeforces</h2>

            <div className="grid grid-cols-3 gap-4 mb-6">
              <div>
                <h3 className="text-3xl font-bold">
                  {stats.codeforcesSolved || 0}
                </h3>

                <p className="text-zinc-400 text-sm">Solved</p>
              </div>

              <div>
                <h3 className="text-3xl font-bold">
                  {stats.codeforcesRating || 0}
                </h3>

                <p className="text-zinc-400 text-sm">Rating</p>
              </div>

              <div>
                <h3 className="text-3xl font-bold">
                  {stats.codeforcesTotalContests || 0}
                </h3>

                <p className="text-zinc-400 text-sm">Contests</p>
              </div>
            </div>

            <div className="space-y-2 text-zinc-300">
              <p>Max Rating: {stats.codeforcesMaxRating || 0}</p>
            </div>
          </div>
        </div>

        {/* Goal Card */}

        <div
          className="
            bg-zinc-900
            border
            border-zinc-800
            rounded-2xl
            p-6
            mb-8
          "
        >
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold">🎯 Next Milestone</h2>

            <select
              value={goalType}
              onChange={handleGoalChange}
              disabled={loadingGoals || savingGoal}
              className="
                bg-zinc-950
                border
                border-zinc-700
                rounded-lg
                px-3
                py-2
                disabled:opacity-50
                disabled:cursor-not-allowed
              "
            >
              <option value="codeforces">Codeforces Rating</option>

              <option value="leetcode">LeetCode Rating</option>

              <option value="problems">Problems Solved</option>
            </select>
          </div>

          <div className="flex gap-3 mb-6">
            <input
              type="number"
              value={goalValue}
              onChange={e => setGoalValue(Number(e.target.value))}
              disabled={loadingGoals || savingGoal}
              placeholder="Enter Goal"
              className="
                flex-1
                bg-zinc-950
                border
                border-zinc-700
                rounded-lg
                px-4
                py-2
                disabled:opacity-50
              "
            />

            <button
              onClick={saveGoal}
              disabled={loadingGoals || savingGoal}
              className="
                bg-violet-600
                hover:bg-violet-700
                px-5
                rounded-lg
                disabled:opacity-50
                disabled:cursor-not-allowed
              "
            >
              {savingGoal ? "Saving..." : "Save"}
            </button>
          </div>

          {goalError && (
            <div
              className="
                bg-red-500/10
                border
                border-red-500
                text-red-400
                p-3
                rounded-xl
                mb-4
              "
            >
              {goalError}
            </div>
          )}

          {loadingGoals ? (
            <p className="text-zinc-400 text-center">Loading milestones...</p>
          ) : hasGoal ? (
            <>
              <div className="flex justify-between mb-3">
                <span className="text-3xl font-bold">{currentValue}</span>

                <span className="text-zinc-400">Goal: {savedGoal}</span>
              </div>

              <div className="w-full bg-zinc-800 h-3 rounded-full">
                <div
                  className="
                    bg-violet-500
                    h-3
                    rounded-full
                    transition-all
                  "
                  style={{
                    width: `${progress}%`,
                  }}
                />
              </div>

              <p className="text-zinc-400 mt-4">
                {Math.max(savedGoal - currentValue, 0)}{" "}
                {goalType === "problems" ? "problems" : "rating"} remaining
              </p>
            </>
          ) : (
            <div
              className="
                mt-4
                rounded-2xl
                border
                border-dashed
                border-zinc-700
                p-6
                text-center
              "
            >
              <div className="text-4xl mb-3">🎯</div>

              <h3 className="text-xl font-semibold">No goal set yet</h3>

              <p className="text-zinc-400 mt-2">
                Enter your target above and click
                <span className="text-violet-400 font-medium"> Save</span> to
                start tracking your progress.
              </p>
            </div>
          )}
        </div>

        {/* Actions */}

        <div className="flex flex-wrap gap-4">
          <button
            onClick={() => syncPlatform("codeforces")}
            disabled={syncing !== null}
            className="
              bg-blue-900
              border
              border-zinc-800
              hover:bg-violet-500
              px-5
              py-3
              rounded-xl
              transition-all
              disabled:opacity-50
              disabled:cursor-not-allowed
            "
          >
            {syncing === "codeforces" ? "Syncing..." : "Sync Codeforces"}
          </button>

          <button
            onClick={() => syncPlatform("leetcode")}
            disabled={syncing !== null}
            className="
              bg-blue-900
              border
              border-zinc-800
              hover:bg-violet-500
              px-5
              py-3
              rounded-xl
              transition-all
              disabled:opacity-50
              disabled:cursor-not-allowed
            "
          >
            {syncing === "leetcode" ? "Syncing..." : "Sync LeetCode"}
          </button>
        </div>
        {syncError && <p className="text-red-400 mt-4">{syncError}</p>}
      </div>

      <Footer />
    </div>
  );
}

export default Dashboard;
