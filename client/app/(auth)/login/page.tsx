"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { loginAction } from "@/actions/auth";

const LogInPage = () => {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Input Validations
    if (!email) {
      toast.error("Please enter your email address");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      toast.error("Please enter a valid email address");
      return;
    }
    if (!password) {
      toast.error("Please enter your password");
      return;
    }

    startTransition(async () => {
      const result = await loginAction({ email, password, rememberMe });

      if (result.success && result.user) {
        toast.success("Signed in successfully! Redirecting...");
        const role = result.user.role;
        const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN" || role === "STAFF";

        const searchParams = new URLSearchParams(window.location.search);
        const callbackUrl = searchParams.get("callbackUrl");

        setTimeout(() => {
          if (callbackUrl) {
            window.location.href = callbackUrl;
          } else if (isAdmin) {
            window.location.href = "/admin";
          } else {
            window.location.href = "/profile";
          }
        }, 1000);
      } else {
        toast.error(result.error || "Authentication failed. Please check your credentials.");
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
        <div className="w-full lg:w-1/2 max-w-[450px] flex flex-col justify-center">
      
          {/* Heading */}
          <div className="mb-2">
            <h1 className="text-4xl lg:text-5xl font-serif text-primary font-normal tracking-tight">
              Welcome
            </h1>
          </div>
          
          <p className="text-sm text-muted-foreground mb-8 font-medium">
            Sign in or create an account to continue.
          </p>

          {/* Route Switcher / Toggle */}
          <div className="flex p-1 bg-cream-dark border border-border/40 rounded-full w-full max-w-[280px] mb-8 select-none">
            <Link
              href="/login"
              className="flex-1 py-1.5 px-4 text-center rounded-full bg-white text-primary font-semibold text-xs shadow-xs transition-all"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="flex-1 py-1.5 px-4 text-center rounded-full text-muted-foreground hover:text-primary font-semibold text-xs transition-all"
            >
              Register
            </Link>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Email Field */}
            <div className="space-y-2">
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

            {/* Password Field */}
            <div className="space-y-2">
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
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me and Forgot Password */}
            <div className="flex items-center justify-between text-xs pt-1 select-none">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="remember" 
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(!!checked)}
                  className="border-border rounded-sm data-[state=checked]:bg-primary data-[state=checked]:border-primary cursor-pointer" 
                />
                <label
                  htmlFor="remember"
                  className="font-semibold text-muted-foreground cursor-pointer select-none hover:text-primary transition-colors"
                >
                  Remember me
                </label>
              </div>
              <Link
                href="/forgot-password"
                className="font-semibold text-primary underline hover:text-navy-light transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isPending}
              className="w-full h-12 text-sm font-semibold bg-primary text-primary-foreground hover:bg-navy-light active:bg-navy-dark transition-all rounded-full flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-75 disabled:cursor-not-allowed"
            >
              Sign in
            </button>
          </form>

        </div>
      </div>
    </div>
  );
};

export default LogInPage;
