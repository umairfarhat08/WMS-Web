"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n";

export default function GoogleButton() {
  const { t } = useI18n();
  const [error, setError] = useState("");
  async function signIn() {
    setError("");
    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback` },
    });
    if (authError) setError(t("signInFailed"));
  }
  return (
    <>
      <button className="btn w-full" onClick={signIn}>{t("signInGoogle")}</button>
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
    </>
  );
}
