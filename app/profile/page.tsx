import { GoTo, heading, lead, SampleScreen } from "@/components/sample-screen";
import sample from "@/content/sample.json";

const { account, student } = sample;

const groups = [
  { name: "Account", rows: [["Phone number", account.phone], ["Class", student.class], ["Exam", student.exam]] },
  { name: "Language", rows: [["Lessons and answers", account.voice], ["Words on screen", account.screen]] },
  { name: "Parent", rows: [["Phone number", account.parentPhone], ["Report", "Every week"]] },
];

export default function ProfilePage() {
  return (
    <SampleScreen title="Profile">
      <div className="grid flex-1 content-center gap-8 lg:grid-cols-2 lg:items-center lg:gap-16">
        <section className="flex flex-col gap-5 md:gap-8">
          <div className="flex flex-col gap-3">
            <h1 className={heading}>{student.name}</h1>
            <p className={lead}>
              {student.class}, {student.exam}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:gap-5">
            <GoTo href="/report">Parent report</GoTo>
            <GoTo href="/welcome" quiet>Log out</GoTo>
          </div>
        </section>
        <div className="flex flex-col gap-7 md:gap-[4vh]">
          {groups.map(({ name, rows }) => (
            <section key={name} className="flex flex-col gap-3">
              <h2 className="font-heading text-2xl leading-none font-bold md:text-4xl">{name}</h2>
              <dl className="flex flex-col gap-2 text-xl md:text-[clamp(1.375rem,1.7vw,2rem)]">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4">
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
