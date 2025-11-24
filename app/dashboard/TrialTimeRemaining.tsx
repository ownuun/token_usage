'use client';

import { useState, useEffect } from 'react';

interface TrialTimeRemainingProps {
  trialEndsAt: string; // ISO 8601 string
}

export default function TrialTimeRemaining({ trialEndsAt }: TrialTimeRemainingProps) {
  const [timeRemaining, setTimeRemaining] = useState<string>('');

  useEffect(() => {
    const calculateTimeRemaining = () => {
      const now = new Date().getTime();
      const endTime = new Date(trialEndsAt).getTime();
      const diff = endTime - now;

      if (diff <= 0) {
        setTimeRemaining('체험 기간 종료');
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      setTimeRemaining(`${hours}시간 ${minutes}분 남음`);
    };

    // Calculate immediately
    calculateTimeRemaining();

    // Update every minute (60000ms)
    const intervalId = setInterval(calculateTimeRemaining, 60000);

    // Cleanup on unmount
    return () => clearInterval(intervalId);
  }, [trialEndsAt]);

  return (
    <span className="text-sm text-orange-600 font-medium">
      {timeRemaining}
    </span>
  );
}
