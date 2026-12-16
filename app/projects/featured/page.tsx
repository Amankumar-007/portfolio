import { permanentRedirect } from "next/navigation";

// Featured work now lives at the top of /projects
export default function FeaturedProjectsPage() {
  permanentRedirect("/projects");
}
