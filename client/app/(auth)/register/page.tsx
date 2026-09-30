"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { registerAction } from "@/actions/auth";

const RegisterPage = () => {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter your name");
      return;
    }
    if (!email.trim()) {
      toast.error("Please enter your email address");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      toast.error("Please enter a valid email address");
      return;
    }
    if (!password) {
      toast.error("Please enter a password");
      return;
    }
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    startTransition(async () => {
      const result = await registerAction({ name, email, password });

      if (result.success) {
        toast.success("Account created successfully! Redirecting to sign in...");
        setTimeout(() => {
          router.push("/login");
        }, 1500);
      } else {
        toast.error(result.error || "Registration failed. Please try again.");
      }
    });
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] w-full flex items-center justify-center px-4 py-8 md:py-16 bg-background">
      <div className="w-full max-w-5xl flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-20">
        
        {/* Left Side: Elegant Fragrance Image */}
        <div className="w-full lg:w-1/2 flex justify-center select-none">
          <div className="relative w-full aspect-[4/5] max-w-[450px] lg:max-w-none rounded-sm overflow-hidden shadow-soft border border-border/30">
            <Image
              src="/images/auth_perfume.png"
              alt="Neuvante Premium Fragrance Welcome"
              fill
              className="object-cover"
              priority
            />
          </div>
        </div>

        {/* Right Side: Authentication Form */}
        <div className="w-full lg:w-1/2 max-w-[480px] flex flex-col justify-center">
         
          {/* Heading */}
          <div className="mb-2">
            <h1 className="text-4xl lg:text-5xl font-serif text-primary font-normal tracking-tight">
              Register
            </h1>
          </div>
          
          <p className="text-sm text-muted-foreground mb-8 font-medium">
            Sign in or create an account to continue.
          </p>

          {/* Route Switcher / Toggle */}
          <div className="flex p-1 bg-cream-dark border border-border/40 rounded-full w-full max-w-[280px] mb-8 select-none">
            <Link
              href="/login"
              className="flex-1 py-1.5 px-4 text-center rounded-full text-muted-foreground hover:text-primary font-semibold text-xs transition-all"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="flex-1 py-1.5 px-4 text-center rounded-full bg-white text-primary font-semibold text-xs shadow-xs transition-all"
            >
              Register
            </Link>
          </div>

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSubmit}>
            
            {/* Full Name */}
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs font-semibold text-primary block uppercase tracking-wider">
                Full Name
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isPending}
                className="w-full px-5 h-12 rounded-full border border-border bg-card text-primary placeholder-muted-foreground/50 focus:border-primary focus:ring-0 focus:outline-none transition-colors text-sm"
                required
              />
            </div>

            {/* Email Address */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold text-primary block uppercase tracking-wider">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isPending}
                className="w-full px-5 h-12 rounded-full border border-border bg-card text-primary placeholder-muted-foreground/50 focus:border-primary focus:ring-0 focus:outline-none transition-colors text-sm"
                required
              />
            </div>

            {/* Grid for Passwords */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Password */}
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-semibold text-primary block uppercase tracking-wider">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isPending}
                    className="w-full px-5 pr-12 h-12 rounded-full border border-border bg-card text-primary placeholder-muted-foreground/50 focus:border-primary focus:ring-0 focus:outline-none transition-colors text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-3.5 text-muted-foreground hover:text-primary focus:outline-none cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <Label htmlFor="confirm-password" className="text-xs font-semibold text-primary block uppercase tracking-wider">
                  Confirm
                </Label>
                <div className="relative">
                  <Input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isPending}
                    className="w-full px-5 pr-12 h-12 rounded-full border border-border bg-card text-primary placeholder-muted-foreground/50 focus:border-primary focus:ring-0 focus:outline-none transition-colors text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-3.5 text-muted-foreground hover:text-primary focus:outline-none cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isPending}
              className="w-full h-12 text-sm font-semibold bg-primary text-primary-foreground hover:bg-navy-light active:bg-navy-dark transition-all rounded-full flex items-center justify-center gap-2 cursor-pointer shadow-xs mt-2 disabled:opacity-75 disabled:cursor-not-allowed"
            >
              Create Account
            </button>
          </form>

        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
