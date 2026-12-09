import { redirect } from "next/navigation";

export default function SavedPage() {
  redirect("/tracker?tab=saved");
}
