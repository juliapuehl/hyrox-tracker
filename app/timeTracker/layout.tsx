// components
import Header from "@/components/Header";

export default function ParticipantsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <div className="flex flex-1">{children}</div>
    </div>
  );
}
