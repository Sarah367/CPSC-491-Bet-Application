import { useState } from "react";
import { useAuth } from "../context/useAuth";
import { Link, Navigate } from "react-router-dom";
import { updateDisplayName } from "../services/authService";
import "./ProfilePage.css";

// Maximum number of characters allowed in a user's display name.
const MAX_DISPLAY_NAME_LENGTH = 50;

function formatDate(dateString) {
    if (!dateString) {
        return "Not available";
    }

    return new Date(dateString).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}

function ProfilePage() {
    const { currentUser, loading, isAuthenticated, emailVerified } = useAuth();
    const [savedDisplayName, setSavedDisplayName] = useState(null);
    const [draftName, setDraftName] = useState("");
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    // SCRUM-114: Track confirmation messages after successful profile updates.
    const [success, setSuccess] = useState("");

    const displayName = savedDisplayName ?? currentUser?.displayName ?? "";

    async function handleSave(event) {
        event.preventDefault();

        // Remove unnecessary spaces before validating and saving.
        const trimmedName = draftName.trim();

        // Prevent users from saving an empty or whitespace-only name.
        if (!trimmedName) {
            setError("Display name cannot be empty.");
            return;
        }

        // SCRUM-114: Reject display names exceeding the allowed length.
        if (trimmedName.length > MAX_DISPLAY_NAME_LENGTH) {
            setError("Display name must be 50 characters or fewer.");
            return;
        }

        // SCRUM-114: Skip saving when the display name has not changed.
        if (trimmedName === displayName) {
            setError("");
            setSuccess("");
            setIsEditing(false);
            return;
        }

        // Clear previous feedback before attempting to save.
        setSuccess("");

        // Clear previous errors and disable editing while saving.
        setError("");
        setIsSaving(true);

        try {
            // Update the display name through Firebase Authentication.
            await updateDisplayName(trimmedName);

            // Update the displayed name and close the edit form.
            setSavedDisplayName(trimmedName);
            setIsEditing(false);

            // SCRUM-114: Confirm that Firebase saved the display name.
            setSuccess("Display name updated successfully.");
        } catch {
            // Inform the user if Firebase fails to save the update.
            setError("Unable to update display name. Please try again.");
        } finally {
            // Re-enable editing after the save attempt finishes.
            setIsSaving(false);
        }
    }

    function handleCancel() {
        setDraftName(displayName);

        // Clear feedback when cancelling an edit.
        setError("");
        setSuccess("");

        setIsEditing(false);
    }

    if (loading) {
        return <p>Loading...</p>;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="profile-page">
            <main className="profile-main">
                <h1>Profile</h1>

                <section className="profile-card">
                    <dl className="profile-details">
                        <div className="profile-row">
                            <dt>Display Name</dt>
                            <dd className="profile-name-value">
                                <span>{displayName || "Not set"}</span>
                                {!isEditing && (
                                    <button
                                        type="button"
                                        className="profile-button profile-button-secondary"
                                        onClick={() => {
                                            setDraftName(displayName);
                                            setError("");
                                            setSuccess("");
                                            setIsEditing(true);
                                        }}
                                    >
                                        Edit
                                    </button>
                                )}
                            </dd>
                        </div>

                        {isEditing && (
                            <form className="profile-edit-form" onSubmit={handleSave}>
                                <label htmlFor="display-name">Display name</label>
                                <input
                                    id="display-name"
                                    value={draftName}
                                    onChange={(event) => setDraftName(event.target.value)}
                                    disabled={isSaving}
                                />
                                <div className="profile-edit-actions">
                                    <button type="submit" className="profile-button" disabled={isSaving}>
                                        {isSaving ? "Saving..." : "Save"}
                                    </button>
                                    <button
                                        type="button"
                                        className="profile-button profile-button-secondary"
                                        onClick={handleCancel}
                                        disabled={isSaving}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        )}

                        {error && <p role="alert" className="alert-banner profile-alert">{error}</p>}
                        {/* SCRUM-114: Display confirmation after a successful save. */}
                        {success && <p role="status" className="profile-success">{success}</p>}
                        <div className="profile-row">
                            <dt>Email</dt>
                            <dd>{currentUser.email ?? "Not available"}</dd>
                        </div>
                        <div className="profile-row">
                            <dt>Email Verified</dt>
                            <dd className="profile-verified-value">
                                <span>{emailVerified ? "Yes" : "No"}</span>
                                {!emailVerified && (
                                    <Link to="/verify-email" className="profile-button profile-button-secondary">
                                        Verify Email
                                    </Link>
                                )}
                            </dd>
                        </div>
                        <div className="profile-row">
                            <dt>Account Created</dt>
                            <dd>{formatDate(currentUser.metadata?.creationTime)}</dd>
                        </div>
                        <div className="profile-row">
                            <dt>Last Sign-In</dt>
                            <dd>{formatDate(currentUser.metadata?.lastSignInTime)}</dd>
                        </div>
                    </dl>
                </section>

                {/* Back to Home navigation */}
                <Link to="/home" className="profile-button profile-button-secondary">
                    Back to Home
                </Link>
            </main>
        </div>
    );

}

export default ProfilePage;