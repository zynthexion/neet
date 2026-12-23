import { Languages, UserRound, UsersRound } from "lucide-react";
import { GoTo, IconTile, heading, lead, SampleScreen, card } from "@/components/sample-screen";
import { cn } from "@/lib/utils";
import sample from "@/content/sample.json";

const { account, student } = sample;

const groups = [
  { name: "Account", icon: UserRound, tone: "ink" as const, rows: [["Phone number", account.phone], ["Class", student.class], ["Exam", student.exam]] },
  { name: "Language", icon: Languages, tone: "phy" as const, rows: [["Lessons and answers", account.voice], ["Words on screen", account.screen]] },
  { name: "Parent", icon: UsersRound, tone: "bio" as const, rows: [["Phone number", account.parentPhone], ["Report", "Every week"]] },
];

export default function ProfilePage() {
  return (
    <SampleScreen title="Profile">
      <div className="enter grid flex-1 content-center gap-8 lg:grid-cols-2 lg:items-center lg:gap-16">
        <section className="flex flex-col gap-5 md:gap-8">
          <div className="flex flex-col gap-3">
            <h1 className={heading}>{student.name}</h1>
            <p className={lead}>
              {student.class}, {student.exam}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <GoTo href="/report">Parent report</GoTo>
            <GoTo href="/plans" quiet>Plans</GoTo>
            <GoTo href="/consent" quiet>Parent consent</GoTo>
            <GoTo href="/welcome" quiet>Log out</GoTo>
          </div>
        </section>
        <div className="flex flex-col gap-4">
          {groups.map(({ name, icon, tone, rows }) => (
            <section key={name} className={cn(card, "flex flex-col gap-3")}>
              <h2 className="flex items-center gap-3 font-heading text-h2 leading-none font-semibold">
                <IconTile icon={icon} tone={tone} />
                {name}
              </h2>
              <dl className="flex flex-col text-body">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 border-t border-line py-2.5 first:border-t-0 first:pt-0 last:pb-0">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </SampleScreen>
  );
}
