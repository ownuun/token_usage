import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import ProfileForm from './ProfileForm';
import DeleteAccountDialog from './DeleteAccountDialog';

export default async function ProfilePage() {
  // Get authenticated user session
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect('/login');
  }

  // Fetch user's current profile data
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      profession: true,
    },
  });

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-md">
        <h1 className="text-2xl font-bold mb-2 text-center">프로필 관리</h1>
        <p className="text-gray-600 text-center mb-6">
          내 정보를 수정하세요
        </p>

        <ProfileForm initialData={user} />
        <DeleteAccountDialog />
      </div>
    </div>
  );
}
