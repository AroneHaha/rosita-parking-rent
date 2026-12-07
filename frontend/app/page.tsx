import { redirect } from "next/navigation";

// shortcut: no dashboard yet, so the home page sends everyone to login; replace once the dashboard exists.
export default function Home() {
  redirect("/login");
}
