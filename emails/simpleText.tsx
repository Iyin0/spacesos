import { SectionData } from "@/lib/types";
import { Body, Container, Markdown, Section, Html } from "@react-email/components";

export function SimpleLayout({
  sections,
}: {
  sections: SectionData[];
}) {
  return (
    <Html>
      <Body style={{ fontFamily: "sans-serif", backgroundColor: "#f9f9f9" }}>
        <Container style={{ backgroundColor: "#fff", padding: "20px", borderRadius: "8px" }}>
          {sections.map((s) => (
            <Section key={s.id} style={{ marginBottom: "16px" }}>
              <Markdown>{s.content}</Markdown>
            </Section>
          ))}
        </Container>
      </Body>
    </Html>
  );
}