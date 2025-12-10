import React, { useState, useEffect } from 'react';

const CountdownTimer = ({ endTime, startTime, status, onTimerEnd }) => {
  const [timeLeft, setTimeLeft] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const targetTime = status === 'scheduled' 
        ? new Date(startTime).getTime() 
        : new Date(endTime).getTime();
      
      const difference = targetTime - now;

      if (difference <= 0) {
        setTimeLeft(status === 'scheduled' ? 'Dimulai!' : 'Selesai!');
        setIsUrgent(false);
        
        // Trigger callback when timer ends (only once)
        if (!hasEnded && onTimerEnd) {
          setHasEnded(true);
          onTimerEnd();
        }
        return;
      }

      // Set urgent flag if less than 30 seconds for active auctions
      if (status === 'active' && difference < 30000) {
        setIsUrgent(true);
      } else {
        setIsUrgent(false);
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      let timeString = '';
      if (days > 0) {
        timeString = `${days}h ${hours}j ${minutes}m`;
      } else if (hours > 0) {
        timeString = `${hours}j ${minutes}m ${seconds}d`;
      } else if (minutes > 0) {
        timeString = `${minutes}m ${seconds}d`;
      } else {
        timeString = `${seconds}d`;
      }

      setTimeLeft(timeString);
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(interval);
  }, [endTime, startTime, status, onTimerEnd, hasEnded]);

  // Reset hasEnded when endTime or status changes
  useEffect(() => {
    setHasEnded(false);
  }, [endTime, status]);

  return (
    <div className={`font-bold ${isUrgent ? 'text-red-600 animate-pulse' : 'text-gray-700'}`}>
      {status === 'scheduled' && 'Mulai dalam: '}
      {status === 'active' && 'Berakhir dalam: '}
      {timeLeft}
    </div>
  );
};

export default CountdownTimer;
