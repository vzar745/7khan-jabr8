import { createFileRoute } from "@tanstack/react-router";
import { AlgebraQuest } from "@/components/algebra-quest";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <AlgebraQuest />;
}
