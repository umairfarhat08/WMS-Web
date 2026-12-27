"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function GoogleButton() {
  const [error, setError] = useState("");
  async function signIn() {
    setError("");
    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback` },
    });
    if (authError) setError("Could not start Google sign-in. Try again.");
  }
  return (
    <>
      <button className="btn w-full" onClick={signIn}>Sign in with Google</button>
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
    </>
  );
}
