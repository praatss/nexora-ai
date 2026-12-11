import type { Metadata } from "next";
import { ProsePage } from "@/components/site/prose-page";
import { appConfig } from "@/config/app.config";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <ProsePage title={`About ${appConfig.shortName}`} intro={appConfig.description}>
      <section>
        <h2>What NEXORA is</h2>
        <p>
          NEXORA is an independent, open-source AI assistant application. The website, design, conversation experience and the
          assistant&apos;s personality and safety instructions are original to this project.
        </p>
      </section>
      <section>
        <h2>What NEXORA is not</h2>
        <p>
          NEXORA did not train its own foundation model. {appConfig.modelAttribution} You can also run NEXORA on your own computer
          with a local model through Ollama.
        </p>
      </section>
      <section>
        <h2>What it can do today</h2>
        <ul>
          <li>Hold multi-turn conversations with streamed, well-formatted answers.</li>
          <li>Help with writing, learning, planning, brainstorming and coding.</li>
          <li>Keep your conversation history in your browser, with rename, search, export and delete.</li>
        </ul>
        <p className="mt-3">
          It cannot browse the internet, read files, send emails or take actions outside the conversation, and it says so rather
          than pretending.
        </p>
      </section>
      <section>
        <h2>Open source</h2>
        <p>
          The full source code is available on <a href={appConfig.repositoryUrl}>GitHub</a> under the MIT licence. Contributions,
          bug reports and ideas are welcome.
        </p>
      </section>
    </ProsePage>
  );
}
