import React, { useState } from "react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

function ProfileLink() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    leetcodeUsername: "",
    codeforcesHandle: "",
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = e => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });

    setErrorMessage("");
  };

  const handleSubmit = async e => {
    e.preventDefault();

    setErrorMessage("");

    const profiles = {
      leetcodeUsername: formData.leetcodeUsername.trim(),
      codeforcesHandle: formData.codeforcesHandle.trim(),
    };

    if (!profiles.leetcodeUsername && !profiles.codeforcesHandle) {
      setErrorMessage("Please enter at least one profile");
      return;
    }

    setLoading(true);

    let profilesLinked = false;

    try {
      await api.post("/profiles/link", profiles);

      profilesLinked = true;

      const syncRequests = [];

      if (profiles.codeforcesHandle) {
        syncRequests.push(api.post("/stats/sync/codeforces"));
      }

      if (profiles.leetcodeUsername) {
        syncRequests.push(api.post("/stats/sync/leetcode"));
      }

      await Promise.all(syncRequests);

      navigate("/dashboard");
    } catch (error) {
      const message = error.response?.data?.message || "Something went wrong";

      if (profilesLinked) {
        setErrorMessage(
          `Profiles saved, but synchronization failed: ${message}`
        );
      } else {
        setErrorMessage(message);
      }
    } finally {
      setLoading(false);
    }
  };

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

      <main
        className="
          flex-1
          flex
          items-start
          justify-center
          px-8
          py-10
        "
      >
        <div className="max-w-2xl mx-auto">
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
              Profile Settings
            </p>

            <h1 className="text-4xl font-bold mt-3">Linked Profiles</h1>

            <p className="text-zinc-400 mt-3">
              Connect your coding platforms to sync statistics and track
              progress.
            </p>
          </div>

          {errorMessage && (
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
              {errorMessage}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="
              bg-zinc-900
              border
              border-zinc-800
              rounded-2xl
              p-8
            "
          >
            {/* LeetCode Username */}

            <div className="mb-6">
              <label
                htmlFor="leetcodeUsername"
                className="block text-zinc-300 mb-2"
              >
                LeetCode Username
              </label>

              <input
                id="leetcodeUsername"
                type="text"
                name="leetcodeUsername"
                placeholder="Enter LeetCode username"
                onChange={handleChange}
                value={formData.leetcodeUsername}
                disabled={loading}
                className="
                  w-full
                  bg-zinc-950
                  border
                  border-zinc-800
                  rounded-xl
                  px-4
                  py-3
                  focus:outline-none
                  focus:border-violet-500
                  transition-all
                  disabled:opacity-50
                  disabled:cursor-not-allowed
                "
              />
            </div>

            {/* Codeforces Handle */}

            <div className="mb-6">
              <label
                htmlFor="codeforcesHandle"
                className="block text-zinc-300 mb-2"
              >
                Codeforces Handle
              </label>

              <input
                id="codeforcesHandle"
                type="text"
                name="codeforcesHandle"
                placeholder="Enter Codeforces handle"
                onChange={handleChange}
                value={formData.codeforcesHandle}
                disabled={loading}
                className="
                  w-full
                  bg-zinc-950
                  border
                  border-zinc-800
                  rounded-xl
                  px-4
                  py-3
                  focus:outline-none
                  focus:border-violet-500
                  transition-all
                  disabled:opacity-50
                  disabled:cursor-not-allowed
                "
              />
            </div>

            {/* Submit Button */}

            <button
              type="submit"
              disabled={loading}
              className="
                w-full
                bg-violet-600
                hover:bg-violet-700
                px-6
                py-3
                rounded-xl
                font-medium
                transition-all
                disabled:opacity-50
                disabled:cursor-not-allowed
              "
            >
              {loading ? "Saving & Syncing..." : "Save & Sync Profiles"}
            </button>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default ProfileLink;
