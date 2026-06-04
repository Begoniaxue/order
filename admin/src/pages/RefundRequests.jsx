import React, { useState, useEffect } from 'react';
import {
  Table, Button, Modal, Form, Select, Tag, message,
  Space, Tabs, Card, Avatar, Descriptions, Input
} from 'antd';
import {
  CheckOutlined, CloseOutlined, EyeOutlined,
  ClockCircleOutlined, CheckCircleOutlined, CloseCircleOutlined
} from '@ant-design/icons';
import request from '../utils/request';
import dayjs from 'dayjs';

const { Option } = Select;
const { TabPane } = Tabs;
const { TextArea } = Input;

function RefundRequests() {
  const [requests, setRequests] = useState([]);
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [activeTab, setActiveTab] = useState('pending');
  const [modalVisible, setModalVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [currentRequest, setCurrentRequest] = useState(null);
  const [auditType, setAuditType] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    loadRequests();
  }, []);

  useEffect(() => {
    filterRequests();
  }, [activeTab, requests]);

  const loadRequests = async () => {
    try {
      const response = await request.get('/refund-requests');
      setRequests(response.data || []);
    } catch (error) {
      console.error('加载退菜申请失败:', error);
    }
  };

  const filterRequests = () => {
    setFilteredRequests(requests.filter(r => r.status === activeTab));
  };

  const handleViewDetail = (record) => {
    setCurrentRequest(record);
    setDetailVisible(true);
  };

  const handleAudit = (record, type) => {
    setCurrentRequest(record);
    setAuditType(type);
    form.resetFields();
    setModalVisible(true);
  };

  const handleAuditSubmit = async (values) => {
    setLoading(true);
    try {
      await request.put(`/refunds/${currentRequest._id}/review`, {
        status: auditType,
        auditOpinion: values.auditOpinion
      });
      message.success(auditType === 'approved' ? '审核通过' : '审核拒绝');
      setModalVisible(false);
      loadRequests();
    } catch (error) {
      console.error('审核失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'orange',
      approved: 'green',
      rejected: 'red'
    };
    return colors[status] || 'default';
  };

  const getStatusText = (status) => {
    const texts = {
      pending: '待审核',
      approved: '已通过',
      rejected: '已拒绝'
    };
    return texts[status] || status;
  };

  const getStatusIcon = (status) => {
    const icons = {
      pending: <ClockCircleOutlined />,
      approved: <CheckCircleOutlined />,
      rejected: <CloseCircleOutlined />
    };
    return icons[status] || null;
  };

  const getRefundMethodText = (method) => {
    const texts = {
      original: '原路退回',
      balance: '退至余额',
      cash: '现金退款'
    };
    return texts[method] || method;
  };

  const columns = [
    {
      title: '订单号',
      dataIndex: 'orderId',
      key: 'orderId',
      width: 150,
      render: (_, record) => record.orderId?.orderNo || '-',
    },
    {
      title: '桌台',
      dataIndex: 'tableId',
      key: 'tableId',
      width: 100,
      render: (_, record) => record.tableId?.name || record.orderId?.tableId?.name || '-',
    },
    {
      title: '菜品',
      dataIndex: 'dishId',
      key: 'dishId',
      render: (_, record) => (
        <Space>
          <Avatar
            src={record.dishId?.image}
            size={40}
          />
          <div>
            <div>{record.dishId?.name || '-'}</div>
            <div style={{ color: '#999', fontSize: 12 }}>
              数量：{record.quantity || 1}份
            </div>
          </div>
        </Space>
      ),
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      render: (amount) => (
        <div style={{ color: '#ff6b35', fontWeight: 'bold', fontSize: 16 }}>
          ¥{(amount || 0).toFixed(2)}
        </div>
      ),
    },
    {
      title: '退菜原因',
      dataIndex: 'reason',
      key: 'reason',
      ellipsis: true,
    },
    {
      title: '退款方式',
      dataIndex: 'refundMethod',
      key: 'refundMethod',
      width: 120,
      render: (method) => getRefundMethodText(method),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag color={getStatusColor(status)} icon={getStatusIcon(status)}>
          {getStatusText(status)}
        </Tag>
      ),
    },
    {
      title: '申请时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (time) => dayjs(time).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record)}
          >
            详情
          </Button>
          {record.status === 'pending' && (
            <>
              <Button
                type="link"
                icon={<CheckOutlined />}
                onClick={() => handleAudit(record, 'approved')}
                style={{ color: '#52c41a' }}
              >
                通过
              </Button>
              <Button
                type="link"
                danger
                icon={<CloseOutlined />}
                onClick={() => handleAudit(record, 'rejected')}
              >
                拒绝
              </Button>
            </>
          )}
        </Space>
      ),
    },
  ];

  const tabItems = [
    { key: 'pending', label: '待审核', icon: <ClockCircleOutlined /> },
    { key: 'approved', label: '已通过', icon: <CheckCircleOutlined /> },
    { key: 'rejected', label: '已拒绝', icon: <CloseCircleOutlined /> }
  ];

  return (
    <div>
      <div className="card-header">
        <div className="page-title" style={{ marginBottom: 0 }}>退菜审核</div>
      </div>

      <Card style={{ marginTop: 16, padding: '0 24px' }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems.map(item => ({
            key: item.key,
            label: (
              <span>
                {item.icon}
                {item.label}
                <Tag
                  color={item.key === 'pending' ? 'orange' : item.key === 'approved' ? 'green' : 'red'}
                  style={{ marginLeft: 8 }}
                >
                  {requests.filter(r => r.status === item.key).length}
                </Tag>
              </span>
            )
          }))}
        />
      </Card>

      <Table
        columns={columns}
        dataSource={filteredRequests}
        rowKey="_id"
        pagination={{ pageSize: 10 }}
        style={{ marginTop: 16 }}
      />

      <Modal
        title={auditType === 'approved' ? '审核通过' : '审核拒绝'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={500}
      >
        {currentRequest && (
          <>
            <div style={{ marginBottom: 16, padding: 16, background: '#f5f5f5', borderRadius: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Avatar src={currentRequest.dishId?.image} size={48} />
                <div>
                  <div style={{ fontWeight: 'bold' }}>{currentRequest.dishId?.name}</div>
                  <div style={{ color: '#ff6b35', fontSize: 16, fontWeight: 'bold' }}>
                    ¥{(currentRequest.amount || 0).toFixed(2)}
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 12, color: '#666' }}>
                <div style={{ marginBottom: 4 }}>
                  <span style={{ color: '#999' }}>退菜原因：</span>
                  {currentRequest.reason}
                </div>
                <div>
                  <span style={{ color: '#999' }}>退款方式：</span>
                  {getRefundMethodText(currentRequest.refundMethod)}
                </div>
              </div>
            </div>

            <Form
              form={form}
              layout="vertical"
              onFinish={handleAuditSubmit}
            >
              <Form.Item
                name="auditOpinion"
                label="审核意见"
                rules={auditType === 'rejected' ? [{ required: true, message: '请输入拒绝原因' }] : []}
              >
                <TextArea
                  rows={3}
                  placeholder={auditType === 'rejected' ? '请输入拒绝原因' : '请输入审核意见（选填）'}
                />
              </Form.Item>

              <Form.Item>
                <Space style={{ width: '100%' }}>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={loading}
                    block
                    danger={auditType === 'rejected'}
                    icon={auditType === 'approved' ? <CheckOutlined /> : <CloseOutlined />}
                    style={{
                      background: auditType === 'approved' ? '#52c41a' : '#ff4d4f',
                      borderColor: auditType === 'approved' ? '#52c41a' : '#ff4d4f'
                    }}
                  >
                    {auditType === 'approved' ? '确认通过' : '确认拒绝'}
                  </Button>
                </Space>
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>

      <Modal
        title="退菜申请详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={600}
      >
        {currentRequest && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="订单号">
              {currentRequest.orderId?.orderNo || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="桌台">
              {currentRequest.tableId?.name || currentRequest.orderId?.tableId?.name || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="菜品">
              <Space>
                <Avatar src={currentRequest.dishId?.image} size={32} />
                {currentRequest.dishId?.name} × {currentRequest.quantity || 1}
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label="退菜金额">
              <span style={{ color: '#ff6b35', fontWeight: 'bold' }}>
                ¥{(currentRequest.amount || 0).toFixed(2)}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="退菜原因">
              {currentRequest.reason}
            </Descriptions.Item>
            <Descriptions.Item label="退款方式">
              {getRefundMethodText(currentRequest.refundMethod)}
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={getStatusColor(currentRequest.status)}>
                {getStatusText(currentRequest.status)}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="申请人">
              {currentRequest.createdBy?.username || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="申请时间">
              {dayjs(currentRequest.createdAt).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
            {currentRequest.auditOpinion && (
              <Descriptions.Item label="审核意见">
                {currentRequest.auditOpinion}
              </Descriptions.Item>
            )}
            {currentRequest.auditedBy && (
              <Descriptions.Item label="审核人">
                {currentRequest.auditedBy?.username || '-'}
              </Descriptions.Item>
            )}
            {currentRequest.auditedAt && (
              <Descriptions.Item label="审核时间">
                {dayjs(currentRequest.auditedAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}

export default RefundRequests;
