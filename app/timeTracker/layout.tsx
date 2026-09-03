// components
import AuthGate from "@/components/AuthGate";
import Header from "@/components/Header";

export default function ParticipantsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex flex-col h-screen">
      <Header />
      <div className="flex flex-1 min-h-0">
        <AuthGate>{children}</AuthGate>
      </div>
    </div>
  );
}
