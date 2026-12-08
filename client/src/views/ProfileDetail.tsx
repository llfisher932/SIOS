import { useEffect, useState } from "react";
import { Button, Link } from "@mui/material";
import { ArrowBack } from "@mui/icons-material";
import { Link as RouterLink, useParams } from "react-router";
import {
  addMyContact,
  canLinkStudents,
  getMyProfile,
  getProfile,
  linkStudent,
  removeMyContact,
  unlinkStudent,
  updateMyContact,
  updateMyParentProfile,
  updateStaffProfile,
} from "../api/api";
import type { Contact, LinkedStudent, ParentProfile, StaffProfile } from "../api/api";
import { useAuth } from "../auth/AuthContext";
import PageShell from "../components/PageShell";
import LoadState from "../components/LoadState";
import ParentProfileCard from "../components/profile/ParentProfileCard";
import StaffProfileCard from "../components/profile/StaffProfileCard";
import DeactivateProfile from "../components/profile/DeactivateProfile";
import EditParentProfile from "../components/profile/EditParentProfile";
import EditStaffProfile from "../components/profile/EditStaffProfile";
import ContactFormDialog from "../components/profile/ContactFormDialog";
import RemoveContact from "../components/profile/RemoveContact";
import LinkStudentDialog from "../components/profile/LinkStudentDialog";
import UnlinkStudent from "../components/profile/UnlinkStudent";

// /profile shows your own; /profiles/:id shows someone else's. The server decides what's visible.
const ProfileDetail = () => {
  const { id } = useParams();
  const { account, refresh } = useAuth();
  const [profile, setProfile] = useState<ParentProfile | StaffProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false; // a slow response for the previous id shouldn't overwrite this one
    const load = async () => {
      setProfile(null);
      setError(null);
      try {
        const result = id ? await getProfile(Number(id)) : await getMyProfile();
        if (!ignore) setProfile(result);
      } catch (err) {
        if (!ignore) setError(err instanceof Error ? err.message : "Couldn't load this profile.");
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [id]);

  const title = (p: ParentProfile | StaffProfile) =>
    id ? `${p.firstName} ${p.lastName}` : `Hello, ${p.firstName} ${p.lastName}`;

  // Never on your own profile, even when opened by id.
  const canManage =
    account?.role === "SUPER_ADMIN" &&
    profile !== null &&
    profile.accountId !== account.id &&
    profile.status !== undefined &&
    profile.status !== "INACTIVE";
  // The header menu shows your email, so pick up a change there too.
  const savedOwnProfile = async (saved: ParentProfile) => {
    const emailChanged = saved.email !== profile?.email;
    setProfile(saved);
    if (emailChanged) await refresh();
  };

  // Parents edit their own profile at /profile.
  const canEditOwn = !id && profile?.kind === "PARENT";
  const actions = canManage ? (
    <>
      {profile.kind === "STAFF" && (
        <EditStaffProfile
          profile={profile}
          save={(changes) => updateStaffProfile(profile.accountId, changes)}
          onSaved={setProfile}
        />
      )}
      <DeactivateProfile profile={profile} onDeactivated={setProfile} />
    </>
  ) : (
    canEditOwn && <EditParentProfile profile={profile} save={updateMyParentProfile} onSaved={savedOwnProfile} />
  );

  const canManageLinks = !!id && account !== null && canLinkStudents(account) && profile?.kind === "PARENT";
  const canLink = canManageLinks && profile.status !== "INACTIVE";

  return (
    <PageShell>
      {id && (
        <Link
          component={RouterLink}
          to="/profiles"
          variant="body2"
          sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, alignSelf: "flex-start" }}>
          <ArrowBack fontSize="small" />
          Profile search
        </Link>
      )}
      {!profile ? (
        <LoadState error={error} />
      ) : profile.kind === "STAFF" ? (
        <StaffProfileCard profile={profile} title={title(profile)} actions={actions} />
      ) : (
        <ParentProfileCard
          profile={profile}
          title={title(profile)}
          actions={actions}
          {...(canEditOwn && {
            contactActions: (contact: Contact) => (
              <>
                <ContactFormDialog
                  contact={contact}
                  save={(changes) => updateMyContact(contact.id, changes)}
                  onSaved={setProfile}
                />
                <RemoveContact contact={contact} remove={() => removeMyContact(contact.id)} onRemoved={setProfile} />
              </>
            ),
            addContact: <ContactFormDialog save={addMyContact} onSaved={setProfile} />,
          })}
          {...(id && {
            // Only staff open other people's profiles, and staff can view student pages.
            studentActions: (student: LinkedStudent) => (
              <>
                <Button component={RouterLink} to={`/students/${student.id}`} variant="outlined" size="small">
                  More Info
                </Button>
                {canManageLinks && (
                  <UnlinkStudent
                    student={student}
                    parent={profile}
                    unlink={() => unlinkStudent(profile.accountId, student.id)}
                    onUnlinked={setProfile}
                  />
                )}
              </>
            ),
          })}
          {...(canLink && {
            linkStudent: (
              <LinkStudentDialog
                profile={profile}
                link={(studentId) => linkStudent(profile.accountId, studentId)}
                onLinked={setProfile}
              />
            ),
          })}
        />
      )}
    </PageShell>
  );
};

export default ProfileDetail;
