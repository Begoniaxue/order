import React, { useState, useEffect } from 'react';
import {
  Table, Button, Modal, Form, Input, InputNumber, Select,
  Tag, message, Space, Popconfirm, DatePicker, Switch
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined,
  StopOutlined, PlayCircleOutlined, CalendarOutlined,
  GiftOutlined, DollarOutlined
} from '@ant-design/icons';
import request from '../utils/request';
import dayjs from 'dayjs';

const { Option } = Select;
const { RangePicker } = DatePicker;

function StoredValueActivities() {
  const [activities, setActivities] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    loadActivities();
  }, []);

  const loadActivities = async () => {
    try {
      const response = await request.get('/stored-value-activities');
      setActivities(response.data || []);
    } catch (error) {
      console.error('加载储值活动失败:', error);
    }
  };

  const handleAdd = () => {
    setEditingActivity(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingActivity(record);
    form.setFieldsValue({
      ...record,
      validPeriod: record.startDate && record.endDate ? [dayjs(record.startDate), dayjs(record.endDate)] : null
    });
    setModalVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/stored-value-activities/${id}`);
      message.success('删除成功');
      loadActivities();
    } catch (error) {
      console.error('删除失败:', error);
    }
  };

  const handleToggleStatus = async (record) => {
    try {
      const newStatus = record.status === 'active' ? 'inactive' : 'active';
      await request.put(`/stored-value-activities/${record._id}`, { status: newStatus });
      message.success(newStatus === 'active' ? '活动已启用' : '活动已停用');
      loadActivities();
    } catch (error) {
      console.error('更新状态失败:', error);
    }
  };

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      const activityData = {
        ...values,
        startTime: values.validPeriod?.[0]?.toDate(),
        endTime: values.validPeriod?.[1]?.toDate()
      };
      delete activityData.validPeriod;

      if (editingActivity) {
        await request.put(`/stored-value/activities/${editingActivity._id}`, activityData);
        message.success('修改成功');
      } else {
        await request.post('/stored-value/activities', activityData);
        message.success('添加成功');
      }
      setModalVisible(false);
      loadActivities();
    } catch (error) {
      console.error('提交失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    return status === 'active' ? 'green' : 'red';
  };

  const getStatusText = (status) => {
    return status === 'active' ? '启用' : '停用';
  };

  const columns = [
    {
      title: '活动名称',
      dataIndex: 'name',
      key: 'name',
      render: (name, record) => (
        <Space direction="vertical" size={0}>
          <div style={{ fontWeight: 500 }}>{name}</div>
          <div style={{ color: '#999', fontSize: 12 }}>
            <CalendarOutlined style={{ marginRight: 4 }} />
            {record.startDate && record.endDate
              ? `${dayjs(record.startDate).format('YYYY-MM-DD')} 至 ${dayjs(record.endDate).format('YYYY-MM-DD')}`
              : '永久有效'
            }
          </div>
        </Space>
      ),
    },
    {
      title: '充值金额',
      dataIndex: 'rechargeAmount',
      key: 'rechargeAmount',
      width: 120,
      render: (amount) => (
        <div style={{ color: '#ff6b35', fontWeight: 'bold', fontSize: 16 }}>
          ¥{amount.toFixed(2)}
        </div>
      ),
    },
    {
      title: '赠送金额',
      dataIndex: 'giftAmount',
      key: 'giftAmount',
      width: 120,
      render: (amount) => (
        <div style={{ color: '#52c41a', fontWeight: 'bold' }}>
          <GiftOutlined style={{ marginRight: 4 }} />
          ¥{amount.toFixed(2)}
        </div>
      ),
    },
    {
      title: '赠送积分',
      dataIndex: 'giftPoints',
      key: 'giftPoints',
      width: 120,
      render: (points) => (
        <div style={{ color: '#faad14', fontWeight: 'bold' }}>
          {points || 0} 积分
        </div>
      ),
    },
    {
      title: '有效期',
      dataIndex: 'validPeriod',
      key: 'validPeriod',
      render: (_, record) => {
        const now = dayjs();
        const start = record.startDate ? dayjs(record.startDate) : null;
        const end = record.endDate ? dayjs(record.endDate) : null;
        
        if (!start && !end) {
          return <Tag color="blue">永久有效</Tag>;
        }
        if (end && now.isAfter(end)) {
          return <Tag color="red">已过期</Tag>;
        }
        if (start && now.isBefore(start)) {
          return <Tag color="orange">未开始</Tag>;
        }
        return <Tag color="green">进行中</Tag>;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag color={getStatusColor(status)}>
          {getStatusText(status)}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title={`确定要${record.status === 'active' ? '停用' : '启用'}该活动吗？`}
            onConfirm={() => handleToggleStatus(record)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              danger={record.status === 'active'}
              icon={record.status === 'active' ? <StopOutlined /> : <PlayCircleOutlined />}
            >
              {record.status === 'active' ? '停用' : '启用'}
            </Button>
          </Popconfirm>
          <Popconfirm
            title="确定要删除这个活动吗？"
            onConfirm={() => handleDelete(record._id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="card-header">
        <div className="page-title" style={{ marginBottom: 0 }}>储值活动管理</div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增活动
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={activities}
        rowKey="_id"
        pagination={{ pageSize: 10 }}
        style={{ marginTop: 16 }}
      />

      <Modal
        title={editingActivity ? '编辑活动' : '新增活动'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            giftPoints: 0,
            status: 'active'
          }}
        >
          <Form.Item
            name="name"
            label="活动名称"
            rules={[{ required: true, message: '请输入活动名称' }]}
          >
            <Input placeholder="请输入活动名称，如：充100送20" />
          </Form.Item>

          <div style={{ display: 'flex', gap: 16 }}>
            <Form.Item
              name="rechargeAmount"
              label="充值金额"
              rules={[{ required: true, message: '请输入充值金额' }]}
              style={{ flex: 1 }}
            >
              <InputNumber
                min={0}
                step={0.01}
                style={{ width: '100%' }}
                placeholder="请输入充值金额"
                prefix="¥"
              />
            </Form.Item>

            <Form.Item
              name="giftAmount"
              label="赠送金额"
              rules={[{ required: true, message: '请输入赠送金额' }]}
              style={{ flex: 1 }}
            >
              <InputNumber
                min={0}
                step={0.01}
                style={{ width: '100%' }}
                placeholder="请输入赠送金额"
                prefix="¥"
              />
            </Form.Item>
          </div>

          <Form.Item
            name="giftPoints"
            label="赠送积分"
            rules={[{ required: true, message: '请输入赠送积分' }]}
          >
            <InputNumber
              min={0}
              step={1}
              style={{ width: '100%' }}
              placeholder="请输入赠送积分"
            />
          </Form.Item>

          <Form.Item
            name="validPeriod"
            label="有效期"
          >
            <RangePicker
              style={{ width: '100%' }}
              placeholder={['开始日期', '结束日期']}
            />
            <div style={{ color: '#999', fontSize: 12, marginTop: 4 }}>
              不选择则表示永久有效
            </div>
          </Form.Item>

          <Form.Item
            name="status"
            label="状态"
            valuePropName="checked"
            getValueFromProps={(props) => props.value === 'active'}
            getValueFromEvent={(checked) => checked ? 'active' : 'inactive'}
          >
            <Switch checkedChildren="启用" unCheckedChildren="禁用" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              {editingActivity ? '保存修改' : '新增活动'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default StoredValueActivities;
