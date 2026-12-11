import type { Metadata } from "next";
import { ProsePage } from "@/components/site/prose-page";
import { appConfig } from "@/config/app.config";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <ProsePage title="Privacy" intro="A plain-English summary of what happens to your messages.">
      <section>
        <h2>Your messages go to an AI provider</h2>
        <p>
          To generate a reply, the messages in your current conversation are sent from NEXORA&apos;s server to the AI inference
          provider. {appConfig.modelAttribution} The provider processes them under its own terms and privacy policy (see
          GroqCloud&apos;s published policies). NEXORA does not use your messages to train any model.
        </p>
      </section>
      <section>
        <h2>Your history stays in your browser</h2>
        <p>
          Conversation history is stored in your browser&apos;s local storage on this device. It is not uploaded to a NEXORA
          database, is not synchronised between devices, and is deleted if you clear your browser data or use the delete
          options in the app.
        </p>
      </section>
      <section>
        <h2>What NEXORA&apos;s server keeps</h2>
        <ul>
          <li>The server does not store or log the content of your conversations.</li>
          <li>
            To enforce fair-use limits, it stores short-lived counters keyed by a random guest identifier (kept in a cookie) and
            your IP address, in a rate-limiting database (Upstash Redis). These counters expire automatically within a day.
          </li>
          <li>The hosting provider (Vercel) keeps standard, short-lived request logs.</li>
        </ul>
      </section>
      <section>
        <h2>Please don&apos;t share sensitive information</h2>
        <p>
          Avoid entering passwords, financial details, health information or anything confidential. This is a public demo of an
          open-source project, not a secure or private service.
        </p>
      </section>
      <section>
        <h2>Questions</h2>
        <p>
          Open an issue on <a href={appConfig.repositoryUrl}>GitHub</a>. For security concerns, see the repository&apos;s security
          policy.
        </p>
      </section>
    </ProsePage>
  );
}
