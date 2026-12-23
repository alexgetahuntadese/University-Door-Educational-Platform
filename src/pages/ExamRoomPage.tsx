import { Link } from "react-router-dom";
import { ArrowLeft, DoorOpen, Plus, Sparkles, Users, Zap } from "lucide-react";
import StarField from "@/components/StarField";
import ExamRoomPreview from "@/components/ExamRoomPreview";
import TopBar from "@/components/TopBar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePageTitle } from "@/hooks/usePageTitle";
import { isCloudflareRoomsConfigured, sharedRoomsUnavailable, sharedRoomsMessage } from "@/lib/sessionUtils";

const ExamRoomPage = () => {
  usePageTitle("Timed Online Exam Room", "Create or join a live Ethiopian curriculum practice exam with a room code.");

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-purple-950 via-violet-900 to-purple-950 p-4 pt-20">
      <StarField starCount={50} shootingCount={3} />
      <TopBar />
      <main className="relative z-10 mx-auto max-w-5xl">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-white hover:bg-white/10">
          <ArrowLeft className="h-4 w-4" /> Home
        </Link>

        <Card className="relative mb-8 overflow-hidden border-white/20 bg-white/10 backdrop-blur-md">
          <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500" />
          <CardHeader className="pb-6 text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-r from-purple-500 to-pink-500 shadow-lg shadow-purple-500/30">
              <Users className="h-10 w-10 text-white" />
            </div>
            <CardTitle className="mb-2 text-3xl font-bold text-white">Timed Online Exam Room</CardTitle>
            <CardDescription className="text-lg text-blue-100">
              Start together, then answer questions at your own pace.
            </CardDescription>
            <div className="mt-4 flex flex-wrap justify-center gap-4 text-sm text-white/80">
              <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-yellow-400" /> Self-paced questions</span>
              <span className="flex items-center gap-2"><Zap className="h-4 w-4 text-orange-400" /> Live leaderboard</span>
            </div>
          </CardHeader>
        </Card>

        <div className="grid gap-5 md:grid-cols-2">
          <Card className="exam-option-card border-white/20 bg-white/10 backdrop-blur-md">
            <CardContent className="flex h-full flex-col p-6">
              <Plus className="mb-4 h-8 w-8 text-purple-200" />
              <h2 className="text-xl font-semibold text-white">Create Room</h2>
              <p className="my-3 flex-1 text-sm text-white/75">Choose a grade, subject and difficulty, then share the room code with classmates.</p>
              <Link to="/exam-room/create" className="rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 px-5 py-3 text-center font-semibold text-white hover:from-purple-500 hover:to-pink-500">
                Create Room
              </Link>
            </CardContent>
          </Card>
          <Card className="exam-option-card border-white/20 bg-white/10 backdrop-blur-md">
            <CardContent className="flex h-full flex-col p-6">
              <DoorOpen className="mb-4 h-8 w-8 text-pink-200" />
              <h2 className="text-xl font-semibold text-white">Join Room</h2>
              <p className="my-3 flex-1 text-sm text-white/75">Enter the room code shared by your host and join the waiting room.</p>
              <Link to="/exam-room/join" className="rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-center font-semibold text-white hover:bg-white/20">
                Join Room
              </Link>
            </CardContent>
          </Card>
        </div>
        <div className="mt-8 max-w-xl"><ExamRoomPreview /></div>
        {!isCloudflareRoomsConfigured && (
          <p role="status" className="mt-6 rounded-xl border border-white/15 bg-white/5 p-4 text-sm text-white/75">
            {sharedRoomsUnavailable ? sharedRoomsMessage : "Rooms created in this development environment are limited to this browser."}
          </p>
        )}
      </main>
    </div>
  );
};

export default ExamRoomPage;
