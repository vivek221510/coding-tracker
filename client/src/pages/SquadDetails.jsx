import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import api from "../api/axios";
import Footer from "../components/Footer";

function SquadDetails() {
  const { squadId } = useParams();
  const navigate = useNavigate();

  const [squad, setSquad] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [requests, setRequests] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);

  const [showRequests, setShowRequests] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [copied, setCopied] = useState(false);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [requestsError, setRequestsError] = useState("");
  const [leaderboardError, setLeaderboardError] = useState("");

  const currentUserIsCreator =
    !!currentUser && squad?.createdBy?._id === currentUser._id;

  const currentUserIsAdmin =
    !!currentUser &&
    !!squad?.admins.some(admin => admin._id === currentUser._id);

  const canManageRequests = currentUserIsCreator || currentUserIsAdmin;

  // Copy Invite Code

  const copyJoinCode = async () => {
    setActionError("");

    try {
      await navigator.clipboard.writeText(squad.joinCode);

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      setActionError("Unable to copy invite code.");
    }
  };

  // Fetch Squad Details

  const fetchSquad = async () => {
    const response = await api.get(`/squads/${squadId}`);

    setSquad(response.data.data);

    return response.data.data;
  };

  // Fetch Current User

  const fetchCurrentUser = async () => {
    const response = await api.get("/users/current-user");

    setCurrentUser(response.data.data);

    return response.data.data;
  };

  // Fetch Leaderboard

  const fetchLeaderboard = async () => {
    setLeaderboardError("");

    try {
      const response = await api.get(`/squads/${squadId}/leaderboard`);

      setLeaderboard(response.data.data);
    } catch (error) {
      setLeaderboardError(
        error.response?.data?.message || "Unable to fetch leaderboard."
      );
    }
  };

  // Leave Squad

  const leaveSquad = async () => {
    if (actionLoading || currentUserIsCreator) return;

    if (!window.confirm("Are you sure you want to leave this squad?")) {
      return;
    }

    setActionLoading(true);
    setActionError("");

    try {
      await api.delete(`/squads/${squadId}/leave`);

      navigate("/squads", { replace: true });
    } catch (error) {
      setActionError(error.response?.data?.message || "Unable to leave squad.");
    } finally {
      setActionLoading(false);
    }
  };

  // Fetch Pending Requests

  const fetchRequests = async () => {
    setRequestsError("");

    try {
      const response = await api.get(`/squads/${squadId}/requests`);

      setRequests(response.data.data);
    } catch (error) {
      setRequestsError(
        error.response?.data?.message || "Unable to fetch pending requests."
      );
    }
  };

  // Initial Page Loading

  const fetchInitialData = async () => {
    setLoading(true);
    setErrorMessage("");
    setActionError("");
    setRequestsError("");
    setLeaderboardError("");

    setSquad(null);
    setCurrentUser(null);
    setRequests([]);
    setLeaderboard([]);

    setShowMembers(false);
    setShowRequests(false);
    setCopied(false);

    try {
      const [squadData, userData] = await Promise.all([
        fetchSquad(),
        fetchCurrentUser(),
      ]);

      const isCreator = squadData.createdBy._id === userData._id;

      const isAdmin = squadData.admins.some(
        admin => admin._id === userData._id
      );

      if (isCreator || isAdmin) {
        await Promise.all([fetchRequests(), fetchLeaderboard()]);
      } else {
        await fetchLeaderboard();
      }
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Unable to load squad details."
      );
    } finally {
      setLoading(false);
    }
  };

  // Promote Member

  const promoteMember = async memberId => {
    if (actionLoading || !currentUserIsCreator) return;

    if (!window.confirm("Promote this member to admin?")) {
      return;
    }

    setActionLoading(true);
    setActionError("");

    let updated = false;

    try {
      await api.patch(`/squads/${squadId}/promote/${memberId}`);

      updated = true;

      await fetchSquad();
    } catch (error) {
      setActionError(
        updated
          ? "Member promoted, but unable to refresh squad details."
          : error.response?.data?.message || "Unable to promote member."
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Demote Admin

  const demoteMember = async memberId => {
    if (actionLoading || !currentUserIsCreator) return;

    if (!window.confirm("Demote this admin?")) {
      return;
    }

    setActionLoading(true);
    setActionError("");

    let updated = false;

    try {
      await api.patch(`/squads/${squadId}/demote/${memberId}`);

      updated = true;

      await fetchSquad();
    } catch (error) {
      setActionError(
        updated
          ? "Admin demoted, but unable to refresh squad details."
          : error.response?.data?.message || "Unable to demote admin."
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Remove Member

  const removeMember = async memberId => {
    if (actionLoading || !canManageRequests) return;

    if (!window.confirm("Remove this member?")) {
      return;
    }

    setActionLoading(true);
    setActionError("");

    let updated = false;

    try {
      await api.delete(`/squads/${squadId}/members/${memberId}`);

      updated = true;

      await Promise.all([fetchSquad(), fetchLeaderboard()]);
    } catch (error) {
      setActionError(
        updated
          ? "Member removed, but unable to refresh squad details."
          : error.response?.data?.message || "Unable to remove member."
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Accept Join Request

  const acceptRequest = async requestId => {
    if (actionLoading || !canManageRequests) return;

    setActionLoading(true);
    setActionError("");

    let updated = false;

    try {
      await api.patch(`/squads/requests/${requestId}/accept`);

      updated = true;

      await Promise.all([fetchRequests(), fetchSquad(), fetchLeaderboard()]);
    } catch (error) {
      setActionError(
        updated
          ? "Request accepted, but unable to refresh squad details."
          : error.response?.data?.message || "Unable to accept request."
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Reject Join Request

  const rejectRequest = async requestId => {
    if (actionLoading || !canManageRequests) return;

    setActionLoading(true);
    setActionError("");

    try {
      await api.patch(`/squads/requests/${requestId}/reject`);

      await fetchRequests();
    } catch (error) {
      setActionError(
        error.response?.data?.message || "Unable to reject request."
      );
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, [squadId]);

  // Loading and Error Screen

  if (loading || errorMessage || !squad || !currentUser) {
    return (
      <div
        className="
          min-h-screen
          flex
          flex-col
          bg-zinc-950
          text-zinc-100
        "
      >
        <Navbar />

        <main
          className="
            flex-1
            flex
            flex-col
            items-center
            justify-center
            gap-4
            px-6
          "
        >
          {loading ? (
            <p>Loading Squad...</p>
          ) : (
            <>
              <p className="text-red-400">
                {errorMessage || "Unable to load squad."}
              </p>

              <button
                onClick={fetchInitialData}
                className="
                  bg-blue-600
                  hover:bg-blue-700
                  px-5
                  py-2
                  rounded-xl
                "
              >
                Retry
              </button>

              <button
                onClick={() => navigate("/squads")}
                className="
                  text-zinc-400
                  hover:text-white
                "
              >
                Back to Squads
              </button>
            </>
          )}
        </main>

        <Footer />
      </div>
    );
  }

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
          <div className="flex flex-wrap justify-between items-start gap-6">
            <div>
              <p className="text-amber-400 uppercase tracking-[0.25em] text-sm">
                Squad Headquarters
              </p>

              <h1 className="text-5xl font-bold mt-4">⚔ {squad.name}</h1>

              <div className="flex gap-3 mt-5">
                <span>
                  {squad.isPrivate ? "Private Squad" : "Public Squad"}
                </span>

                <span>Join Code: {squad.joinCode}</span>
              </div>

              <p className="text-amber-400 text-sm mt-3">
                Your Role:{" "}
                {currentUserIsCreator
                  ? "Creator"
                  : currentUserIsAdmin
                    ? "Admin"
                    : "Member"}
              </p>
              {!currentUserIsCreator && (
                <button
                  onClick={leaveSquad}
                  disabled={actionLoading}
                  className="
                    mt-4
                    px-5
                    py-2
                    border
                    border-red-500/40
                    text-red-400
                    hover:bg-red-500/10
                    rounded-xl
                    font-medium
                    transition-all
                    disabled:opacity-50
                    disabled:cursor-not-allowed
                  "
                >
                  Leave Squad
                </button>
              )}
            </div>

            {/* Invite Code */}

            <div
              className="
                mt-8
                bg-zinc-900
                border
                border-zinc-800
                rounded-2xl
                p-6
              "
            >
              <div className="flex justify-between items-center gap-4">
                <div>
                  <p className="text-zinc-400 text-sm uppercase tracking-wider">
                    Invite Code
                  </p>

                  <h2 className="text-3xl font-bold tracking-[0.35em] mt-2">
                    {squad.joinCode}
                  </h2>

                  <p className="text-zinc-500 mt-2">
                    Share this code to invite members
                  </p>
                </div>

                <button
                  onClick={copyJoinCode}
                  className="
                    bg-blue-600
                    hover:bg-blue-700
                    px-5
                    py-3
                    rounded-xl
                    font-medium
                    transition-all
                  "
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>

            {/* Notification Bell */}

            {canManageRequests && (
              <button
                onClick={() => {
                  setActionError("");
                  setShowRequests(true);
                }}
                aria-label="View pending requests"
                className="
                  relative
                  bg-zinc-900
                  border
                  border-zinc-800
                  rounded-xl
                  p-3
                  hover:border-amber-500
                "
              >
                🔔
                {requests.length > 0 && (
                  <span
                    className="
                      absolute
                      -top-2
                      -right-2
                      bg-red-500
                      w-5
                      h-5
                      rounded-full
                      flex
                      items-center
                      justify-center
                      text-xs
                    "
                  >
                    {requests.length}
                  </span>
                )}
              </button>
            )}
          </div>
        </section>

        {/* General Action Error */}

        {actionError && !showMembers && !showRequests && (
          <div
            className="
              mx-8
              mt-6
              p-4
              rounded-xl
              border
              border-red-500/30
              bg-red-500/10
              text-red-400
            "
          >
            {actionError}
          </div>
        )}

        {/* Main Content */}

        <div className="p-8 grid lg:grid-cols-3 gap-6">
          {/* Left Side */}

          <div className="lg:col-span-2 space-y-6">
            {/* Leadership */}

            <div
              className="
                bg-zinc-900
                border
                border-zinc-800
                rounded-3xl
                p-6
              "
            >
              <h2 className="text-2xl font-bold mb-6">Leadership</h2>

              <div className="mb-6">
                <p className="text-zinc-500 text-sm">Creator</p>

                <p className="text-xl font-semibold mt-2">
                  👑 {squad.createdBy.username}
                </p>
              </div>

              <div>
                <p className="text-zinc-500 text-sm mb-3">Admins</p>

                <div className="flex flex-wrap gap-3">
                  {squad.admins.map(admin => (
                    <div
                      key={admin._id}
                      className="
                        px-4
                        py-2
                        rounded-xl
                        bg-zinc-800
                      "
                    >
                      🛡 {admin.username}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Members */}

            <div
              className="
                bg-zinc-900
                border
                border-zinc-800
                rounded-3xl
                p-6
              "
            >
              <h2 className="text-2xl font-bold mb-6">Members</h2>

              <div className="grid md:grid-cols-2 gap-3">
                {squad.members.slice(0, 5).map(member => (
                  <div
                    key={member.user._id}
                    className="
                      bg-zinc-800
                      px-4
                      py-3
                      rounded-xl
                    "
                  >
                    {member.user.username}
                  </div>
                ))}
              </div>

              <button
                onClick={() => {
                  setActionError("");
                  setShowMembers(true);
                }}
                className="
                  mt-4
                  text-amber-400
                  hover:text-amber-300
                  font-medium
                "
              >
                View All Members ({squad.members.length})
              </button>
            </div>
          </div>

          {/* Right Side */}

          <div className="space-y-6">
            {/* Top Performers */}

            <div
              className="
                bg-zinc-900
                border
                border-zinc-800
                rounded-3xl
                p-6
              "
            >
              <p>🏆 Top Performers</p>

              <div className="mt-5 space-y-4">
                {leaderboardError ? (
                  <div>
                    <p className="text-red-400 text-sm">{leaderboardError}</p>

                    <button
                      onClick={fetchLeaderboard}
                      disabled={actionLoading}
                      className="text-blue-400 mt-2"
                    >
                      Retry
                    </button>
                  </div>
                ) : leaderboard.length === 0 ? (
                  <p className="text-zinc-400">No leaderboard available.</p>
                ) : (
                  leaderboard.slice(0, 3).map((member, index) => (
                    <div
                      key={member.userId}
                      className="flex justify-between items-center"
                    >
                      <div>
                        <p className="font-medium">
                          {index === 0 && "🥇 "}
                          {index === 1 && "🥈 "}
                          {index === 2 && "🥉 "}

                          {member.username}
                        </p>

                        <p className="text-zinc-500 text-sm">
                          CF {member.codeforcesRating} • LC{" "}
                          {Math.round(member.leetcodeRating)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-bold">{member.totalSolved}</p>

                        <p className="text-xs text-zinc-500">Solved</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <button
                onClick={() => navigate(`/squads/${squadId}/leaderboard`)}
                className="
                  w-full
                  mt-6
                  bg-zinc-800
                  hover:bg-zinc-700
                  py-3
                  rounded-xl
                  transition-all
                "
              >
                View Leaderboard
              </button>
            </div>

            {/* Total Members */}

            <div
              className="
                bg-zinc-900
                border
                border-zinc-800
                rounded-3xl
                p-6
              "
            >
              <p className="text-zinc-500">Total Members</p>

              <h2 className="text-5xl font-bold mt-3">
                {squad.members.length}
              </h2>
            </div>

            {/* Total Admins */}

            <div
              className="
                bg-zinc-900
                border
                border-zinc-800
                rounded-3xl
                p-6
              "
            >
              <p className="text-zinc-500">Admins</p>

              <h2 className="text-5xl font-bold mt-3">{squad.admins.length}</h2>
            </div>

            {/* Squad Status */}

            <div
              className="
                bg-zinc-900
                border
                border-amber-500/30
                rounded-3xl
                p-6
              "
            >
              <p className="text-amber-400">Squad Status</p>

              <h2 className="text-2xl font-bold mt-3">Active</h2>

              <p className="text-zinc-400 mt-3">Ready for competition</p>
            </div>
          </div>
        </div>

        {/* Members Modal */}

        {showMembers && (
          <div
            className="
              fixed
              inset-0
              bg-black/60
              flex
              items-center
              justify-center
              z-50
              p-4
            "
          >
            <div
              className="
                w-full
                max-w-2xl
                bg-zinc-900
                border
                border-zinc-800
                rounded-3xl
                p-6
              "
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Squad Members</h2>

                <button
                  onClick={() => setShowMembers(false)}
                  aria-label="Close members"
                  className="
                    text-zinc-400
                    hover:text-white
                    text-xl
                  "
                >
                  ✕
                </button>
              </div>

              {actionError && (
                <p className="text-red-400 mb-4">{actionError}</p>
              )}

              {actionLoading && (
                <p className="text-blue-400 mb-4">Updating squad...</p>
              )}

              <div
                className="
                  grid
                  md:grid-cols-2
                  gap-3
                  max-h-[500px]
                  overflow-y-auto
                "
              >
                {squad.members.map(member => {
                  const memberId = member.user._id;

                  const isCreator = squad.createdBy._id === memberId;

                  const isAdmin = squad.admins.some(
                    admin => admin._id === memberId
                  );

                  const isCurrentUser = currentUser._id === memberId;

                  const canPromote =
                    currentUserIsCreator && !isCreator && !isAdmin;

                  const canDemote =
                    currentUserIsCreator && isAdmin && !isCreator;

                  const canRemove =
                    !isCreator &&
                    !isCurrentUser &&
                    (currentUserIsCreator || (currentUserIsAdmin && !isAdmin));

                  return (
                    <div
                      key={memberId}
                      className="
                        bg-zinc-800
                        rounded-xl
                        p-4
                      "
                    >
                      <p className="font-medium">
                        {member.user.username}

                        {isCurrentUser && (
                          <span className="text-zinc-500 text-xs ml-2">
                            (You)
                          </span>
                        )}
                      </p>

                      {/* Member Role */}

                      <div className="mt-2">
                        {isCreator && (
                          <span className="text-yellow-400 text-xs">
                            👑 Creator
                          </span>
                        )}

                        {isAdmin && !isCreator && (
                          <span className="text-blue-400 text-xs">🛡 Admin</span>
                        )}

                        {!isAdmin && !isCreator && (
                          <span className="text-zinc-400 text-xs">Member</span>
                        )}
                      </div>

                      {/* Member Management */}

                      <div className="flex flex-wrap gap-2 mt-3">
                        {canPromote && (
                          <button
                            onClick={() => promoteMember(memberId)}
                            disabled={actionLoading}
                            className="
                              bg-blue-600
                              hover:bg-blue-700
                              px-3
                              py-1
                              rounded-lg
                              text-xs
                              disabled:opacity-50
                              disabled:cursor-not-allowed
                            "
                          >
                            Promote
                          </button>
                        )}

                        {canDemote && (
                          <button
                            onClick={() => demoteMember(memberId)}
                            disabled={actionLoading}
                            className="
                              bg-orange-600
                              hover:bg-orange-700
                              px-3
                              py-1
                              rounded-lg
                              text-xs
                              disabled:opacity-50
                              disabled:cursor-not-allowed
                            "
                          >
                            Demote
                          </button>
                        )}

                        {canRemove && (
                          <button
                            onClick={() => removeMember(memberId)}
                            disabled={actionLoading}
                            className="
                              bg-red-600
                              hover:bg-red-700
                              px-3
                              py-1
                              rounded-lg
                              text-xs
                              disabled:opacity-50
                              disabled:cursor-not-allowed
                            "
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Pending Requests Modal */}

        {showRequests && canManageRequests && (
          <div
            className="
              fixed
              inset-0
              bg-black/60
              flex
              items-center
              justify-center
              z-50
              p-4
            "
          >
            <div
              className="
                w-full
                max-w-lg
                bg-zinc-900
                border
                border-zinc-800
                rounded-3xl
                p-6
              "
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Pending Requests</h2>

                <button
                  onClick={() => setShowRequests(false)}
                  aria-label="Close requests"
                  className="
                    text-zinc-400
                    hover:text-white
                  "
                >
                  ✕
                </button>
              </div>

              {actionError && (
                <p className="text-red-400 mb-4">{actionError}</p>
              )}

              {actionLoading && (
                <p className="text-blue-400 mb-4">Processing request...</p>
              )}

              {requestsError ? (
                <div>
                  <p className="text-red-400">{requestsError}</p>

                  <button
                    onClick={fetchRequests}
                    disabled={actionLoading}
                    className="text-blue-400 mt-3"
                  >
                    Retry
                  </button>
                </div>
              ) : requests.length === 0 ? (
                <p className="text-zinc-400">No pending requests</p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {requests.map(request => (
                    <div
                      key={request._id}
                      className="
                        bg-zinc-800
                        rounded-xl
                        p-4
                      "
                    >
                      <p className="font-semibold">{request.user.username}</p>

                      <p className="text-zinc-500 text-sm">
                        {request.user.email}
                      </p>

                      <div className="flex gap-2 mt-4">
                        <button
                          onClick={() => acceptRequest(request._id)}
                          disabled={actionLoading}
                          className="
                            bg-green-600
                            hover:bg-green-700
                            px-4
                            py-2
                            rounded-lg
                            disabled:opacity-50
                            disabled:cursor-not-allowed
                          "
                        >
                          Accept
                        </button>

                        <button
                          onClick={() => rejectRequest(request._id)}
                          disabled={actionLoading}
                          className="
                            bg-red-600
                            hover:bg-red-700
                            px-4
                            py-2
                            rounded-lg
                            disabled:opacity-50
                            disabled:cursor-not-allowed
                          "
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default SquadDetails;
