import { Globe, Mail, MapPin } from "lucide-react";

interface TeamMember {
  id: number;
  name: string;
  role: string;
  country: string;
  city: string;
  email: string;
}

const GLOBAL_TEAM: TeamMember[] = [
  { id: 1, name: "Logeswaran", role: "Head of Technology", country: "India", city: "Chennai", email: "logeswaran@wesscosoft.com" },
  { id: 2, name: "Claire Dupont", role: "European Audit Director", country: "France", city: "Paris", email: "c.dupont@hospitalitymap.com" },
  { id: 3, name: "Kenji Takahashi", role: "Asia-Pacific Regional Lead", country: "Japan", city: "Tokyo", email: "k.takahashi@hospitalitymap.com" },
  { id: 4, name: "Marcus Rivera", role: "Americas Operations Manager", country: "USA", city: "Austin", email: "m.rivera@hospitalitymap.com" },
  { id: 5, name: "Yara Al-Mansoor", role: "Middle East Standards Lead", country: "UAE", city: "Dubai", email: "yara@hospitalitymap.com" },
];

export default function GlobalTeamPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-base md:text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Globe className="h-5 w-5 text-[#16367a]" />
          Global Team
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">Our international presence of mystery audit directors and coordinators</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {GLOBAL_TEAM.map((member) => (
          <div key={member.id} className="p-4 border border-gray-100 rounded-xl bg-white shadow-xs space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-[#16367a] text-white flex items-center justify-center font-bold text-sm">
                {member.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="font-bold text-sm text-gray-900">{member.name}</h3>
                <p className="text-[11px] text-[#16367a] font-medium">{member.role}</p>
              </div>
            </div>

            <div className="pt-2 border-t border-gray-100 space-y-1 text-xs text-gray-500">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-gray-400" />
                {member.city}, {member.country}
              </div>
              <div className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-gray-400" />
                {member.email}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

