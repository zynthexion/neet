import Link from "next/link";
import { Path, Stop, type StopState } from "@/components/roadmap-line";
import { GoTo, heading, item, lead, SampleScreen, small, textLink } from "@/components/sample-screen";
import lesson from "@/content/cell-lesson.json";
import sample from "@/content/sample.json";

const { roadmap, student } = sample;

export default function RoadmapPage() {
  return (
    <SampleScreen title="Full roadmap">
      <div className="flex flex-1 flex-col justify-center gap-8 md:gap-[7vh]">
        <div className="flex flex-col gap-3">
          <h1 className={heading}>{student.name}&rsquo;s month in Biology</h1>
          <p className={lead}>
            It changes every week with how {student.name} is doing.{" "}
            <Link href="/diagnostic/result" className={textLink}>
              Why this plan?
            </Link>
          </p>
        </div>
        <ol className="flex flex-col lg:grid lg:grid-cols-4">
          {roadmap.map(({ week, state, topics }, i) => (
            <li
              key={week}
              aria-current={state === "now" ? "step" : undefined}
              className="relative grid grid-cols-[3rem_1fr] gap-x-4 pb-8 last:pb-0 lg:grid-cols-1 lg:grid-rows-[3rem_auto] lg:gap-y-5 lg:pb-0"
            >
              <Stop state={state as StopState} />
              {i < roadmap.length - 1 && <Path travelled={state === "done"} />}
              <div className="flex flex-col gap-4 lg:pr-8">
                <h2 className="font-heading text-2xl leading-none font-bold md:text-4xl">{week}</h2>
                <ul className="flex flex-col gap-4">
                  {topics.map(({ title, when }) => (
                    <li key={title}>
                      <p className={item}>{title}</p>
                      <p className={small}>{when}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
        <GoTo href="/lesson/cell">Open {lesson.title}</GoTo>
      </div>
    </SampleScreen>
  );
}
