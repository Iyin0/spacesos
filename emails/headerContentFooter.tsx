import * as React from "react";
import { Html, Body, Container, Heading, Section, Text, Markdown } from "@react-email/components";
import { SectionData } from "@/lib/types";


export function HeaderContentFooterLayout({
  header,
  sections,
}: {
  header: string;
  sections: SectionData[];
}) {
  return (
    <Html>
      <Body style={{ fontFamily: "sans-serif", backgroundColor: "#f9f9f9" }}>
        <Container style={{ backgroundColor: "#fff", padding: "20px", borderRadius: "8px" }}>
          <Section style={{ background: "#4f46e5", color: "white", padding: "16px" }}>
            <Heading as="h1" style={{ margin: 0 }}>
              {header}
            </Heading>
          </Section>
          {sections.map((s) => (
            <Section key={s.id} style={{ marginBottom: "16px" }}>
              <Markdown>{s.content}</Markdown>
            </Section>
          ))}
          <Section style={{ fontSize: "12px", color: "gray", marginTop: "20px" }}>
            <Text>© 2025 My Company</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}