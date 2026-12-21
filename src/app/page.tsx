import { redirect } from "next/navigation";

// The overview is the home page. Signed-out visitors go on to sign-in.
export default function HomePage() {
  redirect("/overview");
}
