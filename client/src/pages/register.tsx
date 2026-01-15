import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { registerSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { Brain, Loader2, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { z } from "zod";

const registerFormSchema = registerSchema.extend({
  acceptTerms: z.boolean().refine((val) => val === true, {
    message: "You must accept the Terms & Conditions to create an account",
  }),
});

type RegisterForm = z.infer<typeof registerFormSchema>;

export default function RegisterPage() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      email: "",
      password: "",
      name: "",
      acceptTerms: false,
    },
  });

  const password = form.watch("password");
  const passwordRequirements = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "Contains a number", met: /\d/.test(password) },
    { label: "Contains a letter", met: /[a-zA-Z]/.test(password) },
  ];

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterForm) => {
      const { acceptTerms, ...registerData } = data;
      const response = await apiRequest("POST", "/api/auth/register", registerData);
      return response.json();
    },
    onSuccess: (data) => {
      login(data.user, data.token);
      toast({
        title: "Welcome to EQ-T!",
        description: "Your account has been created successfully.",
      });
      setLocation("/onboarding");
    },
    onError: (error: Error) => {
      toast({
        title: "Registration failed",
        description: error.message || "Could not create your account.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RegisterForm) => {
    registerMutation.mutate(data);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 rounded-full bg-primary/10 mb-4">
            <Brain className="h-10 w-10 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">EQ-T</h1>
          <p className="text-muted-foreground mt-1">Build Your EQ through Micro-practices</p>
        </div>

        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl">Create an account</CardTitle>
            <CardDescription>
              Sign up to start building your emotional intelligence
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Your name"
                          data-testid="input-name"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="you@example.com"
                          data-testid="input-email"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showPassword ? "text" : "password"}
                            placeholder="Create a password"
                            data-testid="input-password"
                            {...field}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-0 top-0 h-full px-3"
                            onClick={() => setShowPassword(!showPassword)}
                            data-testid="button-toggle-password"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {password && (
                  <div className="space-y-2">
                    {passwordRequirements.map((req, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm">
                        <CheckCircle2
                          className={`h-4 w-4 ${
                            req.met ? "text-green-500" : "text-muted-foreground"
                          }`}
                        />
                        <span className={req.met ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}>
                          {req.label}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <FormField
                  control={form.control}
                  name="acceptTerms"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-terms"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel className="text-sm font-normal">
                          I agree to the{" "}
                          <Dialog>
                            <DialogTrigger asChild>
                              <button
                                type="button"
                                className="text-primary hover:underline font-medium"
                                data-testid="link-terms"
                              >
                                Terms & Conditions
                              </button>
                            </DialogTrigger>
                            <DialogContent className="max-w-lg max-h-[80vh]">
                              <DialogHeader>
                                <DialogTitle>Terms & Conditions</DialogTitle>
                              </DialogHeader>
                              <ScrollArea className="h-[60vh] pr-4">
                                <div className="space-y-4 text-sm text-muted-foreground">
                                  <section>
                                    <h3 className="font-semibold text-foreground mb-2">1. Data Collection & Usage</h3>
                                    <p>
                                      EQ-T collects only the information necessary to provide you with a personalized 
                                      emotional intelligence training experience. This includes your name, email address, 
                                      and practice activity data.
                                    </p>
                                  </section>
                                  
                                  <section>
                                    <h3 className="font-semibold text-foreground mb-2">2. Privacy & Data Protection</h3>
                                    <p>
                                      <strong>Your personal data is never shared, sold, or used for any commercial purposes.</strong>{" "}
                                      We do not use your data for marketing, advertising, or any purpose other than providing 
                                      you with EQ-T services.
                                    </p>
                                  </section>
                                  
                                  <section>
                                    <h3 className="font-semibold text-foreground mb-2">3. Administrator Dashboard</h3>
                                    <p>
                                      The administrator dashboard displays only <strong>impersonal, aggregated statistics</strong> such as:
                                    </p>
                                    <ul className="list-disc list-inside mt-2 space-y-1">
                                      <li>Total number of users and active users</li>
                                      <li>Overall skill and practice usage statistics</li>
                                      <li>Aggregate XP and completion metrics</li>
                                    </ul>
                                    <p className="mt-2">
                                      No individual user behavior, personal details, or identifiable information is tracked 
                                      or displayed to administrators beyond basic account information for support purposes.
                                    </p>
                                  </section>
                                  
                                  <section>
                                    <h3 className="font-semibold text-foreground mb-2">4. Data Security</h3>
                                    <p>
                                      Your password is securely encrypted and stored. We implement industry-standard 
                                      security measures to protect your account and data.
                                    </p>
                                  </section>
                                  
                                  <section>
                                    <h3 className="font-semibold text-foreground mb-2">5. Your Rights</h3>
                                    <p>
                                      You may request deletion of your account and all associated data at any time 
                                      by contacting the administrator.
                                    </p>
                                  </section>
                                  
                                  <section>
                                    <h3 className="font-semibold text-foreground mb-2">6. Acceptance</h3>
                                    <p>
                                      By creating an account, you acknowledge that you have read and understood these 
                                      terms and agree to be bound by them.
                                    </p>
                                  </section>
                                </div>
                              </ScrollArea>
                            </DialogContent>
                          </Dialog>
                        </FormLabel>
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full"
                  disabled={registerMutation.isPending}
                  data-testid="button-register"
                >
                  {registerMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    "Create account"
                  )}
                </Button>
              </form>
            </Form>

            <div className="mt-6 text-center text-sm">
              <span className="text-muted-foreground">Already have an account? </span>
              <Link
                href="/login"
                className="text-primary hover:underline font-medium"
                data-testid="link-login"
              >
                Sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
