import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { auth } from "../services/firebase";
import { ensureUserProfile } from "../services/movieFirestore";

export default function LoginScreen() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetMessage, setResetMessage] = useState("");

  async function handleAuthPress() {
    setError("");
    setResetMessage("");
    const trimmedEmail = email.trim();
    if (!trimmedEmail || password.length < 6) {
      setError("Enter an email and a password (at least 6 characters).");
      return;
    }

    try {
      setLoading(true);
      const authAction = isSignUp
        ? createUserWithEmailAndPassword
        : signInWithEmailAndPassword;
      const cred = await authAction(auth, trimmedEmail, password);
      await ensureUserProfile(cred.user.uid);
    } catch (err) {
      setError(err?.message ?? "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError("");
    setResetMessage("");
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Enter your email first, then tap Forgot password.");
      return;
    }

    try {
      setLoading(true);
      await sendPasswordResetEmail(auth, trimmedEmail);
      setResetMessage(`Reset link sent to ${trimmedEmail}. Check your inbox or spam.`);
    } catch (err) {
      setError(err?.message ?? "Could not send reset email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{isSignUp ? "Create account" : "Sign in"}</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {resetMessage ? <Text style={styles.info}>{resetMessage}</Text> : null}

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#6E6E73"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Password (6+ chars)"
        placeholderTextColor="#6E6E73"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <Pressable style={styles.button} onPress={handleAuthPress} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#0B0B0C" />
        ) : (
          <Text style={styles.buttonText}>{isSignUp ? "Sign Up" : "Sign In"}</Text>
        )}
      </Pressable>

      {!isSignUp ? (
        <Pressable style={styles.switchBtn} onPress={handleForgotPassword} disabled={loading}>
          <Text style={styles.switchText}>Forgot password?</Text>
        </Pressable>
      ) : null}

      <Pressable
        style={styles.switchBtn}
        onPress={() => {
          setIsSignUp((prev) => !prev);
          setError("");
          setResetMessage("");
        }}
      >
        <Text style={styles.switchText}>
          {isSignUp ? "Already have an account? Sign in" : "Need an account? Sign up"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0C",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  title: {
    color: "#F5F5F7",
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 4,
  },
  input: {
    backgroundColor: "#161618",
    borderColor: "#26262A",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    color: "#F5F5F7",
  },
  button: {
    backgroundColor: "#F5F5F7",
    borderRadius: 8,
    padding: 13,
    alignItems: "center",
    marginTop: 4,
  },
  buttonText: { color: "#0B0B0C", fontWeight: "700" },
  switchBtn: { paddingVertical: 6, alignItems: "center" },
  switchText: { color: "#8E8E93", fontSize: 13 },
  error: { color: "#FF453A", fontSize: 13 },
  info: { color: "#32D74B", fontSize: 13 },
});