"use client";

import React, { useState } from "react";
import axios from "axios";
import { App, Modal } from "antd";
import { useRouter } from "next/navigation";

import NgoEventForm, { NgoEventFormValues } from "@/components/NgoEventForm";

import { getErrorMessage } from "@/utils/getErrorMessage";
import PageHeader from "@/components/PageHeader";

function Page() {
  const router = useRouter();

  const { message } = App.useApp();

  const [isConfirmModalOpen, setConfirmModalOpen] = useState(false);

  const [pendingValues, setPendingValues] = useState<NgoEventFormValues | null>(
    null,
  );

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (values: NgoEventFormValues) => {
    setPendingValues(values);

    setConfirmModalOpen(true);
  };

  const handleConfirmSave = async () => {
    if (!pendingValues) {
      return;
    }

    try {
      setSaving(true);

      await axios.post("/api/v1/ngo/events/add-events", pendingValues);

      message.success("Event created successfully.");

      router.push("/ngo/blood-donation-events");
    } catch (error) {
      message.error(getErrorMessage(error));
    } finally {
      setSaving(false);

      setConfirmModalOpen(false);

      setPendingValues(null);
    }
  };

  return (
    <>
      <div className="dashboard-page">
        <PageHeader title="Create a blood donation camp" description={<>Create and publish a new blood donation event.</>} />

        <NgoEventForm mode="create" onSubmit={handleSubmit} />
      </div>

      <Modal
        title="Confirm Event Creation"
        open={isConfirmModalOpen}
        centered
        okText="Yes, Create Event"
        cancelText="Review Again"
        confirmLoading={saving}
        onCancel={() => {
          setConfirmModalOpen(false);
        }}
        onOk={handleConfirmSave}
      >
        <p>Please review all event details before continuing.</p>

        <p>
          Clicking <strong>Yes, Create Event</strong> will save this event to
          the database.
        </p>
      </Modal>
    </>
  );
}

export default Page;
