import { useEffect, useState } from "react";
import { Link } from "@mui/material";
import { ArrowBack } from "@mui/icons-material";
import { Link as RouterLink, useParams } from "react-router";
import {
  addMyContact,
  getMyProfile,
  getProfile,
  removeMyContact,
  updateMyContact,
  updateMyParentProfile,
} from "../api/api";
import type { Contact, ParentProfile, StaffProfile } from "../api/api";
import { useAuth } from "../auth/AuthContext";
import PageShell from "../components/PageShell";
import LoadState from "../components/LoadState";
import ParentProfileCard from "../components/profile/ParentProfileCard";
import StaffProfileCard from "../components/profile/StaffProfileCard";
import DeactivateProfile from "../components/profile/DeactivateProfile";
import EditParentProfile from "../components/profile/EditParentProfile";
import ContactFormDialog from "../components/profile/ContactFormDialog";
import RemoveContact from "../components/profile/RemoveContact";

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
  const canDeactivate =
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
  const actions = canDeactivate ? (
    <DeactivateProfile profile={profile} onDeactivated={setProfile} />
  ) : (
    canEditOwn && <EditParentProfile profile={profile} save={updateMyParentProfile} onSaved={savedOwnProfile} />
  );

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
        />
      )}
    </PageShell>
  );
};

export default ProfileDetail;
