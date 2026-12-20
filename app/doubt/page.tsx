import { DoubtScreen } from "@/components/doubt-screen";
import { rehearsedDoubts } from "@/lib/saved";

export default function DoubtPage() {
  return <DoubtScreen rehearsed={rehearsedDoubts("home")} />;
}
