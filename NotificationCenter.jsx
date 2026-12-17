
import { useEffect, useState } from "react";
import {
  Bell,
  Send,
  X,
  Check,
  CheckCheck,
  MessageSquare,
  AlertTriangle,
  Info,
  ClipboardCheck
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "../styles/NotificationCenter.css";

const STORAGE_KEY = "qualityNotifications";

function readNotifications() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function NotificationCenter() {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [notifications, setNotifications] = useState(readNotifications);
  const [isOpen, setIsOpen] = useState(false);
  const [showComposer, setShowComposer] = useState(false);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [recipient, setRecipient] = useState("*");
  const [priority, setPriority] = useState("Normal");
  const [success, setSuccess] = useState("");

  // Listen for notifications added from another browser tab
  useEffect(() => {
    const syncNotifications = (event) => {
      if (event.key === STORAGE_KEY) {
        setNotifications(readNotifications());
      }
    };

    window.addEventListener("storage", syncNotifications);

    return () => {
      window.removeEventListener("storage", syncNotifications);
    };
  }, []);

  // Employee sees notifications addressed to them or everyone.
  // Admin sees all notifications.
  const visibleNotifications = isAdmin
    ? notifications
    : notifications.filter(
        (item) =>
          item.recipient === "*" ||
          item.recipient === user?.employeeId ||
          item.recipient === user?.email
      );

  const unreadCount = isAdmin
    ? 0
    : visibleNotifications.filter(
        (item) => !item.readBy?.includes(user?.employeeId || user?.email)
      ).length;

  const saveNotifications = (updated) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setNotifications(updated);
  };

  // Admin sends a notification
  const handleSend = (event) => {
    event.preventDefault();

    if (!title.trim() || !message.trim()) {
      return;
    }

    const newNotification = {
      id: `NOT-${Date.now()}`,
      title: title.trim(),
      message: message.trim(),
      recipient,
      priority,
      sender: user?.name || "Admin",
      senderRole: user?.role || "admin",
      createdAt: new Date().toISOString(),
      readBy: []
    };

    const updated = [
      newNotification,
      ...notifications
    ];

    saveNotifications(updated);

    setTitle("");
    setMessage("");
    setRecipient("*");
    setPriority("Normal");
    setShowComposer(false);
    setSuccess("Notification sent successfully.");

    setTimeout(() => setSuccess(""), 3000);
  };

  // Employee marks one notification as read
  const markAsRead = (notificationId) => {
    const currentUser = user?.employeeId || user?.email;

    const updated = notifications.map((item) => {
      if (item.id !== notificationId) return item;

      const readBy = item.readBy || [];

      return {
        ...item,
        readBy: readBy.includes(currentUser)
          ? readBy
          : [...readBy, currentUser]
      };
    });

    saveNotifications(updated);
  };

  // Mark all employee notifications as read
  const markAllAsRead = () => {
    const currentUser = user?.employeeId || user?.email;

    const updated = notifications.map((item) => {
      const isForUser =
        item.recipient === "*" ||
        item.recipient === user?.employeeId ||
        item.recipient === user?.email;

      if (!isForUser) return item;

      const readBy = item.readBy || [];

      return {
        ...item,
        readBy: readBy.includes(currentUser)
          ? readBy
          : [...readBy, currentUser]
      };
    });

    saveNotifications(updated);
  };

  const isRead = (item) =>
    item.readBy?.includes(user?.employeeId || user?.email);

  const getIcon = (item) => {
    if (item.priority === "Critical") {
      return <AlertTriangle size={19} />;
    }

    if (item.priority === "Important") {
      return <ClipboardCheck size={19} />;
    }

    return <Info size={19} />;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <div className="notification-center">

      {/* Notification Bell */}
      <button
        type="button"
        className="notification-bell"
        onClick={() => {
          setIsOpen(!isOpen);
          setShowComposer(false);
        }}
        aria-label="Open notifications"
      >
        <Bell size={21} />

        {unreadCount > 0 && (
          <span className="notification-count">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {isOpen && (
        <div className="notification-panel">

          <div className="notification-panel-header">
            <div>
              <h3>Notifications</h3>
              <p>
                {isAdmin
                  ? "Manage employee announcements"
                  : `${unreadCount} unread notification(s)`}
              </p>
            </div>

            <button
              type="button"
              className="notification-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close notifications"
            >
              <X size={19} />
            </button>
          </div>

          {/* Admin Send Button */}
          {isAdmin && (
            <button
              type="button"
              className="send-notification-open"
              onClick={() => setShowComposer(!showComposer)}
            >
              <Send size={17} />
              Send Notification
            </button>
          )}

          {/* Admin Message Form */}
          {isAdmin && showComposer && (
            <form
              className="notification-compose"
              onSubmit={handleSend}
            >
              <h4>New Announcement</h4>

              <label>Send To</label>

              <select
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              >
                <option value="*">All Employees</option>
                <option value="EMP001">
                  Rahul Kumar (EMP001)
                </option>
              </select>

              <label>Notification Title</label>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter notification title"
                maxLength={80}
                required
              />

              <label>Priority</label>

              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="Normal">Normal</option>
                <option value="Important">Important</option>
                <option value="Critical">Critical</option>
              </select>

              <label>Message</label>

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message to employees..."
                rows={4}
                maxLength={1000}
                required
              />

              <button
                type="submit"
                className="notification-send-btn"
              >
                <Send size={16} />
                Send Message
              </button>
            </form>
          )}

          {success && (
            <p className="notification-success">{success}</p>
          )}

          {/* Employee Read Controls */}
          {!isAdmin && unreadCount > 0 && (
            <button
              type="button"
              className="mark-all-read"
              onClick={markAllAsRead}
            >
              <CheckCheck size={16} />
              Mark all as read
            </button>
          )}

          {/* Notification List */}
          <div className="notification-list">

            {visibleNotifications.length > 0 ? (
              visibleNotifications.map((item) => (
                <div
                  className={`notification-item ${
                    !isAdmin && !isRead(item) ? "unread" : ""
                  }`}
                  key={item.id}
                >
                  <div className={`notification-item-icon ${
                    item.priority?.toLowerCase()
                  }`}>
                    {getIcon(item)}
                  </div>

                  <div className="notification-item-content">
                    <div className="notification-item-top">
                      <strong>{item.title}</strong>

                      <span className={`priority-label ${
                        item.priority?.toLowerCase()
                      }`}>
                        {item.priority}
                      </span>
                    </div>

                    <p>{item.message}</p>

                    <small>
                      From: {item.sender} · {formatDate(item.createdAt)}
                    </small>

                    {isAdmin ? (
                      <span className="sent-label">
                        Sent to:{" "}
                        {item.recipient === "*"
                          ? "All Employees"
                          : item.recipient}
                      </span>
                    ) : (
                      !isRead(item) && (
                        <button
                          type="button"
                          className="mark-read-btn"
                          onClick={() => markAsRead(item.id)}
                        >
                          <Check size={14} />
                          Mark as read
                        </button>
                      )
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="notification-empty">
                <MessageSquare size={30} />
                <strong>No notifications yet</strong>
                <p>
                  {isAdmin
                    ? "Messages sent to employees will appear here."
                    : "You will see messages from your Admin here."}
                </p>
              </div>
            )}

          </div>

        </div>
      )}
    </div>
  );
}

export default NotificationCenter;
