import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import api from "../api/axios";
import Footer from "../components/Footer";

function SquadLeaderboard() {
  const navigate = useNavigate();
  const { squadId } = useParams();

  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const fetchLeaderboard = async () => {
    setLoading(true);
    setErrorMessage("");
    setLeaderboard([]);

    try {
      const response = await api.get(`/squads/${squadId}/leaderboard`);

      setLeaderboard(response.data.data);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Unable to fetch leaderboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [squadId]);

  return (
    <div
      className="
        min-h-screen
        flex
        flex-col
        bg-zinc-950
        text-zinc-100
        px-1
        py-1
      "
    >
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}

        <section className="px-8 py-10 border-b border-zinc-900">
          <button
            onClick={() => navigate(`/squads/${squadId}`)}
            className="
              inline-flex
              items-center
              gap-2
              px-4
              py-2
              mb-6
              rounded-full
              bg-zinc-900
              border
              border-zinc-800
              text-zinc-300
              hover:border-yellow-500
              hover:text-yellow-400
              transition-all
            "
          >
            <span className="text-lg">←</span>
            Back to Squad
          </button>

          <p className="text-yellow-400 uppercase tracking-[0.25em] text-sm">
            Squad Rankings
          </p>

          <h1 className="text-5xl font-bold mt-4">🏆 Leaderboard</h1>

          {/* Summary Cards */}

          <div
            className="
              grid
              grid-cols-1
              sm:grid-cols-3
              gap-4
              mt-8
            "
          >
            {/* Members */}

            <div
              className="
                bg-zinc-900
                border
                border-zinc-800
                rounded-2xl
                p-5
              "
            >
              <p className="text-zinc-400 text-sm">Members</p>

              <h2 className="text-3xl font-bold">
                {loading || errorMessage ? "-" : leaderboard.length}
              </h2>
            </div>

            {/* Leader */}

            <div
              className="
                bg-zinc-900
                border
                border-zinc-800
                rounded-2xl
                p-5
              "
            >
              <p className="text-zinc-400 text-sm">Leader</p>

              <h2 className="text-2xl font-bold break-words">
                {loading || errorMessage
                  ? "-"
                  : leaderboard[0]?.username || "-"}
              </h2>
            </div>

            {/* Highest Solved */}

            <div
              className="
                bg-zinc-900
                border
                border-zinc-800
                rounded-2xl
                p-5
              "
            >
              <p className="text-zinc-400 text-sm">Highest Solved</p>

              <h2 className="text-3xl font-bold">
                {loading || errorMessage
                  ? "-"
                  : leaderboard[0]?.totalSolved || 0}
              </h2>
            </div>
          </div>

          <p className="text-zinc-400 mt-4">See who is leading the squad.</p>
        </section>

        {/* Leaderboard Section */}

        <div className="p-8">
          <div
            className="
              bg-zinc-900
              border
              border-zinc-800
              rounded-3xl
              overflow-hidden
            "
          >
            {loading ? (
              /* Loading State */

              <div className="p-10 text-center text-zinc-400">
                Loading leaderboard...
              </div>
            ) : errorMessage ? (
              /* Error State */

              <div
                className="
                  p-10
                  flex
                  flex-col
                  items-center
                  gap-4
                "
              >
                <p className="text-red-400">{errorMessage}</p>

                <button
                  onClick={fetchLeaderboard}
                  className="
                    bg-yellow-500
                    hover:bg-yellow-400
                    text-black
                    px-5
                    py-2
                    rounded-xl
                    font-semibold
                    transition-all
                  "
                >
                  Retry
                </button>
              </div>
            ) : leaderboard.length === 0 ? (
              /* Empty State */

              <div className="p-10 text-center text-zinc-400">
                🏆 No rankings available yet. Sync members' coding profiles to
                generate the leaderboard.
              </div>
            ) : (
              /* Leaderboard Table */

              <div className="overflow-x-auto">
                <div className="min-w-[700px]">
                  {/* Table Header */}

                  <div
                    className="
                      grid
                      grid-cols-5
                      p-5
                      border-b
                      border-zinc-800
                      font-semibold
                      text-zinc-400
                    "
                  >
                    <div>Rank</div>
                    <div>User</div>
                    <div>CF Rating</div>
                    <div>LC Rating</div>
                    <div>Total Solved</div>
                  </div>

                  {/* Leaderboard Rows */}

                  {leaderboard.map((member, index) => (
                    <div
                      key={member.userId}
                      className={`
                        grid
                        grid-cols-5
                        items-center
                        p-5
                        border-b
                        border-zinc-800
                        last:border-b-0
                        transition-all

                        ${
                          index === 0
                            ? "bg-yellow-500/10"
                            : index === 1
                              ? "bg-zinc-200/5"
                              : index === 2
                                ? "bg-orange-500/10"
                                : "hover:bg-zinc-800"
                        }
                      `}
                    >
                      {/* Rank */}

                      <div className="font-semibold">
                        {index === 0
                          ? "🥇 1"
                          : index === 1
                            ? "🥈 2"
                            : index === 2
                              ? "🥉 3"
                              : `#${index + 1}`}
                      </div>

                      {/* Username */}

                      <div>
                        <p className="font-semibold break-words">
                          {member.username}
                        </p>
                      </div>

                      {/* Codeforces Rating */}

                      <div className="text-yellow-400 font-medium">
                        {member.codeforcesRating || 0}
                      </div>

                      {/* LeetCode Rating */}

                      <div className="text-violet-400 font-medium">
                        {Math.round(member.leetcodeRating || 0)}
                      </div>

                      {/* Total Solved */}

                      <div>{member.totalSolved || 0}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default SquadLeaderboard;
