"use client";

import { useCallback, useEffect, useState } from "react";

import Link from "next/link";

import { Spin } from "antd";

import { LeftOutlined } from "@ant-design/icons";

import { useParams } from "next/navigation";

import ApproveNgoButton from "@/components/ApproveNgoButton";
import ResendApprovalEmailButton from "@/components/Admin/ResendApprovalEmailButton";
import DocumentPreview from "@/components/DocumentPreview";
import NgoPhoneEditor from "@/components/Ngo/NgoPhoneEditor";
import {formatNgoType} from "@/data/Ngo";

type NGO = {
  id: string;
  name: string | null;
  type: string | null;
  regNo: string | null;
  estDate: string | null;
  address: string | null;
  website: string | null;
  regCert: string | null;
  createdAt: string | null;
  approvedAt: string | null;

  user?: {
    name?: string | null;
    email?: string | null;
  };

  contact?: {
    name?: string | null;
    designation?: string | null;
    email?: string | null;
    phone?: string | null;
    govtIdUrl?: string | null;
  } | null;

  regions?: {
    locationName?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  }[];
};

export default function NgoDetailsPage() {
  const params = useParams();

  const id = params?.id as string;

  const [ngo, setNgo] = useState<NGO | null>(null);

  const [loading, setLoading] = useState(true);

  const fetchNgo = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/admin/ngo/${id}`, {
        cache: "no-store",
      });

      if (!res.ok) {
        setNgo(null);

        return;
      }

      const data: { data: NGO } = await res.json();

      setNgo(data.data);
    } catch (error) {
      console.error(error);

      setNgo(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;

    fetchNgo();
  }, [id, fetchNgo]);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  if (!ngo) {
    return <p className="p-5">No NGO found</p>;
  }

  return (
    <div className="dashboard-page space-y-5">
      {/* HEADER */}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link href="/admin/ngo-management" className="text-sm !text-gray-500 hover:!text-brand">
            <LeftOutlined className="text-xs" /> All NGOs
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">{ngo.name ?? "NGO details"}</h1>

          <p className="mt-1 text-sm text-gray-500">
            Check the details and documents, then approve. The NGO is emailed when you approve it.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {ngo.approvedAt ? <ResendApprovalEmailButton ngoId={ngo.id} /> : <ApproveNgoButton ngoId={ngo.id} approvedAt={ngo.approvedAt} onApproved={fetchNgo} />}

          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              ngo.approvedAt
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-amber-200 bg-amber-50 text-amber-700"
            }`}
          >
            {ngo.approvedAt ? "Approved" : "Waiting for approval"}
          </span>
        </div>
      </div>

      {/* TOP GRID */}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* BASIC INFO */}

        <section className="rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-100 px-6 py-4">
            <h2 className="text-base font-semibold text-ink m-0">Basic Info</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 p-6 md:grid-cols-2">
            <Info label="Name" value={ngo.name} />

            <Info label="Type" value={formatNgoType(ngo.type)} />

            <Info label="Reg No" value={ngo.regNo} />

            <Info
              label="Established"
              value={
                ngo.estDate
                  ? new Date(ngo.estDate).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })
                  : "N/A"
              }
            />

            <Info
              label="Applied"
              value={
                ngo.createdAt
                  ? new Date(ngo.createdAt).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })
                  : "N/A"
              }
            />

            {ngo.approvedAt && (
              <Info
                label="Approved"
                value={new Date(ngo.approvedAt).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              />
            )}
          </div>
        </section>

        {/* CONTACT */}

        <section className="rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-100 px-6 py-4">
            <h2 className="text-base font-semibold text-ink m-0">Contact</h2>
          </div>

          <div className="p-6">
            {ngo.contact ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <Info label="Name" value={ngo.contact.name} />

                <Info label="Email" value={ngo.contact.email} />

                <Info
                  label="Phone"
                  value={<NgoPhoneEditor phone={ngo.contact.phone} endpoint={`/api/v1/admin/ngo/${ngo.id}`} onSaved={(phone) => setNgo((prev) => prev && { ...prev, contact: { ...prev.contact, phone } })} />}
                />

                <Info label="Role" value={ngo.contact.designation} />
              </div>
            ) : (
              <p className="text-sm text-gray-500">No contact found</p>
            )}
          </div>
        </section>
      </div>

      {/* SECOND GRID */}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* USER INFO */}

        <section className="rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-100 px-6 py-4">
            <h2 className="text-base font-semibold text-ink m-0">User Info</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 p-6 md:grid-cols-2">
            <Info label="Name" value={ngo.user?.name} />

            <Info label="Email" value={ngo.user?.email} />
          </div>
        </section>

        {/* ADDRESS + CERTIFICATE */}

        <div className="space-y-5">
          {/* ADDRESS */}

          <section className="rounded-xl border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-6 py-4">
              <h2 className="text-base font-semibold text-ink m-0">Address</h2>
            </div>

            <div className="space-y-3 p-6">
              <p className="text-sm text-gray-700">{ngo.address || "N/A"}</p>

              {ngo.website && (
                <a
                  href={ngo.website}
                  target="_blank"
                  className="text-sm text-blue-600 hover:underline"
                >
                  {ngo.website}
                </a>
              )}
            </div>
          </section>

          {/* CERTIFICATE */}

          <section className="rounded-xl border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-6 py-4">
              <h2 className="text-base font-semibold text-ink m-0">Documents</h2>
              <p className="text-sm text-gray-500 mt-1 mb-0">Check these match the details above before approving.</p>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2">Registration certificate</div>
                {ngo.regCert ? <DocumentPreview url={ngo.regCert} alt="Registration certificate" height={260} /> : <p className="text-sm text-gray-500">Not uploaded</p>}
              </div>
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2">Contact person&apos;s government ID</div>
                {ngo.contact?.govtIdUrl ? <DocumentPreview url={ngo.contact.govtIdUrl} alt="Government ID" height={260} /> : <p className="text-sm text-gray-500">Not uploaded</p>}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* REGIONS */}

      <section className="rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-6 py-4">
          <h2 className="text-base font-semibold text-ink m-0">Locations Served</h2>
        </div>

        <div className="p-6">
          {!ngo.regions || ngo.regions.length === 0 ? (
            <p className="text-sm text-gray-500">No locations added</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {ngo.regions.map((region, index) => (
                <div key={index} className="rounded-xl bg-gray-50 p-4">
                  <p className="text-sm font-semibold text-gray-800">
                    {region.locationName}
                  </p>

                  <p className="mt-2 text-xs text-gray-500">
                    {region.latitude}, {region.longitude}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/* REUSABLE INFO CARD */

function Info({
  label,
  value,
}: {
  label: string;

  value: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-gray-50 px-4 py-3">
      <p className="mb-1 text-xs text-gray-500">{label}</p>

      <div className="text-sm font-semibold text-gray-800">{value || "N/A"}</div>
    </div>
  );
}
