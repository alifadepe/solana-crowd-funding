import WalletButton from "@/components/WalletButton";
import CreateCampaign from "@/components/CreateCampaign";
import CampaignList from "@/components/CampaignList";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-200">
      <nav className="border-b border-slate-200 bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-md flex items-center justify-center">
              <span className="text-white font-bold text-lg">S</span>
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
              SolanaCrowdFunding
            </h1>
          </div>
          <WalletButton />
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl mb-4">
            Fund the Future
          </h2>
          <p className="text-lg text-slate-600">
            Create decentralized crowdfunding campaigns on the Solana blockchain.
            Secure, transparent, and fast.
          </p>
        </div>

        {/* Dashboard Grid Placeholder */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <CreateCampaign />
          </div>

          <div className="lg:col-span-2">
            <CampaignList />
          </div>
        </div>
      </div>
    </main>
  );
}
