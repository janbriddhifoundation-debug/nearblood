"use client";

import React from "react";
import { Button, Space, Tag } from "antd";
import dayjs from "dayjs";
import ResponsiveTable from "@/components/ResponsiveTable";

export type CertificateManagementRecord = {
  id: string;
  assignedAt: string | null;
  donorName: string;
  patientName: string;
  status: string;
  hasCertificate: boolean;
  donated: boolean | null;
  certificateNumber: string | null;
  request?: unknown;
};

type Props = {
  loading?: boolean;
  requests: CertificateManagementRecord[];
  generatingCertificateId?: string | null;

  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number, pageSize: number) => void;

  onViewDetailsClick: (record: CertificateManagementRecord) => void;

  onDonatedChange: (record: CertificateManagementRecord, donated: boolean | null) => void;

  onGenerateCertificateClick: (record: CertificateManagementRecord) => void;

  onViewCertificateClick: (record: CertificateManagementRecord) => void;
};

function NgoCertificateManagementTable({
  loading,
  requests,
  generatingCertificateId,

  page,
  limit,
  total,
  onPageChange,

  onViewDetailsClick,
  onDonatedChange,
  onGenerateCertificateClick,
  onViewCertificateClick,
}: Props) {
  return (
    <ResponsiveTable
      rowKey="id"
      loading={loading}
      dataSource={requests}
      pagination={{
        current: page,
        pageSize: limit,
        total,
        showSizeChanger: false,
        onChange: onPageChange,
      }}
      scroll={{
        x: 1000,
      }}
      columns={[
        {
          title: "Date",
          dataIndex: "assignedAt",
          key: "assignedAt",
          width: 180,
          render: (value: string | null) =>
            value ? dayjs(value).format("DD MMM YYYY") : "-",
        },

        {
          title: "Patient Name",
          dataIndex: "patientName",
          key: "patientName",
        },

        {
          title: "Donor Name",
          dataIndex: "donorName",
          key: "donorName",
        },

        {
          title: "Status",
          dataIndex: "status",
          key: "status",
          width: 180,
          render: (status: string) => {
            if (status === "REQUEST_CLOSED") {
              return <Tag color="green">Fulfilled</Tag>;
            }

            return <Tag color="blue">Donor Confirmed</Tag>;
          },
        },

        {
          title: "Gave Blood?",
          key: "donated",
          width: 180,
          render: (_: unknown, record: CertificateManagementRecord) => {
            if (record.status !== "REQUEST_CLOSED") {
              return <span className="text-gray-400">After the donation</span>;
            }
            if (record.donated === null) {
              return (
                <Space>
                  <Button size="small" type="primary" onClick={() => onDonatedChange(record, true)}>
                    Yes
                  </Button>
                  <Button size="small" onClick={() => onDonatedChange(record, false)}>
                    No
                  </Button>
                </Space>
              );
            }
            return (
              <Space>
                <Tag color={record.donated ? "green" : "default"} className="!m-0">
                  {record.donated ? "Yes" : "No"}
                </Tag>
                {!record.hasCertificate && (
                  <Button size="small" type="link" onClick={() => onDonatedChange(record, null)}>
                    Change
                  </Button>
                )}
              </Space>
            );
          },
        },

        {
          title: "Action",
          key: "action",
          width: 300,
          render: (_: unknown, record: CertificateManagementRecord) => (
            <Space wrap>
              <Button size="small" onClick={() => onViewDetailsClick(record)}>
                View Details
              </Button>

              {record.hasCertificate ? (
                <Button
                  size="small"
                  type="primary"
                  onClick={() => onViewCertificateClick(record)}
                >
                  View Certificate
                </Button>
              ) : record.donated !== true || record.status !== "REQUEST_CLOSED" ? null : (
                <Button
                  size="small"
                  type="primary"
                  loading={generatingCertificateId === record.id}
                  onClick={() => onGenerateCertificateClick(record)}
                >
                  Generate Certificate
                </Button>
              )}
            </Space>
          ),
        },
      ]}
    />
  );
}

export default NgoCertificateManagementTable;
